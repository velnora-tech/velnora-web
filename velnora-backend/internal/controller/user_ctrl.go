package controller

import (
	"encoding/json"
	"log"
	"net/http"
	"strconv"

	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/middleware"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

type UserCtrl struct {
	svc domain.UserService
}

func NewUserCtrl(svc domain.UserService) *UserCtrl {
	return &UserCtrl{svc: svc}
}

func (c *UserCtrl) Signup(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Email    string `json:"email"`
		Password string `json:"password"`
		Name     string `json:"name"`
		Role     string `json:"role"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		log.Printf("UserCtrl.Signup: JSON decode failed: %v", err)
		respond.BadRequest(w, "bad request")
		return
	}
	if req.Role == "" {
		req.Role = "client"
	}
	u, err := c.svc.Signup(r.Context(), req.Email, req.Password, req.Name, req.Role)
	if err != nil {
		log.Printf("UserCtrl.Signup: %v", err)
		respond.BadRequest(w, err.Error())
		return
	}
	respond.Created(w, map[string]any{"id": u.ID, "email": u.Email, "role": u.Role, "name": u.Name})
}

func (c *UserCtrl) Login(w http.ResponseWriter, r *http.Request) {
	var req struct{ Email, Password string }
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		log.Printf("UserCtrl.Login: JSON decode failed: %v", err)
		respond.BadRequest(w, "bad request")
		return
	}
	token, err := c.svc.Login(r.Context(), req.Email, req.Password)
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
	respond.OK(w, map[string]any{
		"id":         u.ID,
		"email":      u.Email,
		"name":       u.Name,
		"role":       u.Role,
		"created_at": u.CreatedAt,
	})
}

func (c *UserCtrl) ListUsers(w http.ResponseWriter, r *http.Request) {
	users, err := c.svc.ListUsers(r.Context())
	if err != nil {
		respond.Internal(w, "UserCtrl.ListUsers", err)
		return
	}
	respond.OK(w, users)
}

