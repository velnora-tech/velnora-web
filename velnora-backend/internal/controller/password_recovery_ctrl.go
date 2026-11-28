package controller

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/mail"
	"strings"

	"github.com/velnora/velnora-backend/internal/platform/respond"
	"github.com/velnora/velnora-backend/internal/service"
)

type PasswordRecoveryCtrl struct {
	recovery     *service.PasswordRecovery
	resetInitial func(context.Context, string, string) error
}

func NewPasswordRecoveryCtrl(recovery *service.PasswordRecovery, resetInitial func(context.Context, string, string) error) *PasswordRecoveryCtrl {
	return &PasswordRecoveryCtrl{recovery: recovery, resetInitial: resetInitial}
}

func (c *PasswordRecoveryCtrl) Forgot(w http.ResponseWriter, r *http.Request) {
	var payload struct {
		Email string `json:"email"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&payload); err != nil {
		respond.BadRequest(w, "Enter a valid email address.")
		return
	}
	email := strings.TrimSpace(payload.Email)
	address, err := mail.ParseAddress(email)
	if err != nil || address.Address != email || len(email) > 254 {
		respond.BadRequest(w, "Enter a valid email address.")
		return
	}
	if err := c.recovery.Request(r.Context(), email); err != nil {
		if errors.Is(err, service.ErrRecoveryUnavailable) {
			respond.Error(w, http.StatusServiceUnavailable, "Password recovery is temporarily unavailable. Please try again later.")
			return
		}
		respond.Internal(w, "Create password reset", err)
		return
	}
	respond.OK(w, map[string]string{"message": "If an account exists, you will receive a password reset link."})
}

func (c *PasswordRecoveryCtrl) Reset(w http.ResponseWriter, r *http.Request) {
	var payload struct {
		Token    string `json:"token"`
		Password string `json:"new_password"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&payload); err != nil {
		respond.BadRequest(w, "Enter a valid reset token and new password.")
		return
	}
	err := c.recovery.Reset(r.Context(), payload.Token, payload.Password)
	if c.resetInitial != nil && errors.Is(err, service.ErrInvalidResetLink) && strings.Count(payload.Token, ".") == 2 {
		if c.resetInitial(r.Context(), payload.Token, payload.Password) == nil {
			err = nil
		}
	}
	if err != nil {
		if errors.Is(err, service.ErrInvalidResetLink) || errors.Is(err, service.ErrPasswordLength) {
			respond.BadRequest(w, err.Error())
			return
		}
		respond.Internal(w, "Reset password", err)
		return
	}
	respond.OK(w, map[string]string{"message": "Your password was updated."})
}
