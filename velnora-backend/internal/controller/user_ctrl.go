package controller

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"net/mail"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/middleware"
	"github.com/velnora/velnora-backend/internal/platform/respond"
	"github.com/velnora/velnora-backend/internal/platform/turnstile"
	"github.com/velnora/velnora-backend/internal/service"
)

type UserCtrl struct {
	CanManageAdmins func(*http.Request) bool
	svc             domain.UserService
	verify          func(context.Context, string, string) error
}

func NewUserCtrl(svc domain.UserService, verify func(context.Context, string, string) error) *UserCtrl {
	return &UserCtrl{svc: svc, verify: verify}
}

func (c *UserCtrl) Signup(w http.ResponseWriter, r *http.Request) {
	c.createUser(w, r, false)
}

func (c *UserCtrl) CreateTeamMember(w http.ResponseWriter, r *http.Request) {
	c.createUser(w, r, true)
}

func (c *UserCtrl) ListTeamMembers(w http.ResponseWriter, r *http.Request) {
	users, err := c.svc.ListUsers(r.Context())
	if err != nil {
		respond.Internal(w, "List team members", err)
		return
	}
	staff := make([]*domain.User, 0, len(users))
	for _, user := range users {
		switch user.Role {
		case "admin", "hr", "employee", "team":
			staff = append(staff, user)
		}
	}
	respond.OK(w, staff)
}

func (c *UserCtrl) RemoveTeamMember(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil || id <= 0 {
		respond.BadRequest(w, "Invalid team member.")
		return
	}
	removed, err := c.svc.RemoveTeamMember(r.Context(), id)
	if err != nil {
		respond.Internal(w, "Remove team member", err)
		return
	}
	if !removed {
		respond.NotFound(w, "No removable team member found. The super admin must first clear any reporting lines or phase ownership.")
		return
	}
	respond.OK(w, map[string]string{"status": "removed"})
}

func (c *UserCtrl) createUser(w http.ResponseWriter, r *http.Request, staff bool) {
	var req struct {
		Email    string `json:"email"`
		Password string `json:"password"`
		Name     string `json:"name"`
		Role     string `json:"role"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 8192)).Decode(&req); err != nil {
		log.Printf("UserCtrl.Signup: JSON decode failed: %v", err)
		respond.BadRequest(w, "bad request")
		return
	}
	req.Email = strings.TrimSpace(req.Email)
	address, err := mail.ParseAddress(req.Email)
	if err != nil || address.Address != req.Email || len(req.Email) > 254 {
		respond.BadRequest(w, "Enter a valid email address.")
		return
	}
	role := "client"
	if staff {
		switch req.Role {
		case "team", "employee":
			role = "employee"
		case "admin", "hr":
			actor, _ := middleware.RoleFromContext(r.Context())
			if actor != "admin" || (req.Role == "admin" && (c.CanManageAdmins == nil || !c.CanManageAdmins(r))) {
				respond.Error(w, http.StatusForbidden, "Only the super admin can grant admin access.")
				return
			}
			role = req.Role
		default:
			respond.BadRequest(w, "Choose a valid team role.")
			return
		}
	}
	u, err := c.svc.Signup(r.Context(), req.Email, req.Password, strings.TrimSpace(req.Name), role)
	if err != nil {
		switch {
		case errors.Is(err, domain.ErrEmailInUse):
			respond.Error(w, http.StatusConflict, "An account with this email already exists. Sign in or reset your password.")
		case errors.Is(err, service.ErrPasswordLength):
			respond.BadRequest(w, err.Error())
		default:
			respond.Internal(w, "Create user", err)
		}
		return
	}
	respond.Created(w, map[string]any{"id": u.ID, "email": u.Email, "role": u.Role, "name": u.Name})
}

func (c *UserCtrl) Login(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Email, Password string
		Token           string `json:"turnstile_token"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16<<10)).Decode(&req); err != nil {
		log.Printf("UserCtrl.Login: JSON decode failed: %v", err)
		respond.BadRequest(w, "bad request")
		return
	}
	if err := c.verify(r.Context(), req.Token, "login"); err != nil {
		if errors.Is(err, turnstile.ErrRejected) {
			respond.BadRequest(w, "Complete a fresh Cloudflare verification and try again.")
		} else {
			respond.Error(w, http.StatusServiceUnavailable, "Verification is temporarily unavailable. Please try again later.")
		}
		return
	}
	token, err := c.svc.Login(r.Context(), strings.TrimSpace(req.Email), req.Password)
	if err != nil {
		log.Printf("UserCtrl.Login: %v", err)
		respond.Unauthorized(w, "unauthorized")
		return
	}
	respond.OK(w, map[string]string{"token": token})
}

func (c *UserCtrl) Me(w http.ResponseWriter, r *http.Request) {
	val, ok := middleware.UserIDFromContext(r.Context())
	if !ok || val == nil {
		log.Println("UserCtrl.Me: user ID not found in context")
		respond.Unauthorized(w, "unauthorized")
		return
	}

	var uid int64
	switch v := val.(type) {
	case int64:
		uid = v
	case string:
		var err error
		uid, err = strconv.ParseInt(v, 10, 64)
		if err != nil {
			log.Printf("UserCtrl.Me: invalid user id format: %v", err)
			respond.Unauthorized(w, "invalid user id format")
			return
		}
	default:
		log.Printf("UserCtrl.Me: unknown user id type in context: %T", val)
		respond.Unauthorized(w, "unauthorized")
		return
	}

	u, err := c.svc.Me(r.Context(), uid)
	if err != nil {
		log.Printf("UserCtrl.Me: %v", err)
		respond.NotFound(w, "user not found")
		return
	}
	respond.OK(w, u)
}

func (c *UserCtrl) UpdateProfile(w http.ResponseWriter, r *http.Request) {
	val, _ := middleware.UserIDFromContext(r.Context())
	id, ok := val.(int64)
	if !ok || id <= 0 {
		respond.Error(w, http.StatusForbidden, "Profile settings are unavailable for this account.")
		return
	}
	var update domain.UserProfileUpdate
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 3<<20)).Decode(&update); err != nil {
		respond.BadRequest(w, "Enter valid profile details within the upload size limit.")
		return
	}
	user, err := c.svc.UpdateProfile(r.Context(), id, update)
	if errors.Is(err, domain.ErrUserNotFound) {
		respond.NotFound(w, "Account not found.")
	} else if err != nil {
		respond.Internal(w, "Update profile", err)
	} else {
		respond.OK(w, user)
	}
}

func (c *UserCtrl) ChangePassword(w http.ResponseWriter, r *http.Request) {
	val, _ := middleware.UserIDFromContext(r.Context())
	id, ok := val.(int64)
	if !ok || id <= 0 {
		respond.Error(w, http.StatusForbidden, "Password changes are unavailable for this account.")
		return
	}
	var payload struct {
		Current string `json:"current_password"`
		Next    string `json:"new_password"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&payload); err != nil {
		respond.BadRequest(w, "Enter your current and new passwords.")
		return
	}
	err := c.svc.ChangePassword(r.Context(), id, payload.Current, payload.Next)
	switch {
	case errors.Is(err, domain.ErrInvalidCurrentPassword), errors.Is(err, service.ErrPasswordLength):
		respond.BadRequest(w, err.Error())
	case errors.Is(err, domain.ErrUserNotFound):
		respond.NotFound(w, "Account not found.")
	case err != nil:
		respond.Internal(w, "Change password", err)
	default:
		respond.OK(w, map[string]string{"message": "Your password was updated."})
	}
}

func (c *UserCtrl) ListUsers(w http.ResponseWriter, r *http.Request) {
	users, err := c.svc.ListUsers(r.Context())
	if err != nil {
		respond.Internal(w, "UserCtrl.ListUsers", err)
		return
	}
	respond.OK(w, users)
}
