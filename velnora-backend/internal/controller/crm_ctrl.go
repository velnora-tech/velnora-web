package controller

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/respond"
	"github.com/velnora/velnora-backend/internal/platform/turnstile"
)

type CRMCtrl struct {
	svc    domain.CRMService
	verify func(context.Context, string, string) error
}

func NewCRMCtrl(svc domain.CRMService, verify func(context.Context, string, string) error) *CRMCtrl {
	return &CRMCtrl{svc: svc, verify: verify}
}

func (c *CRMCtrl) CreateLead(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Name    string `json:"name"`
		Email   string `json:"email"`
		Company string `json:"company"`
		Budget  string `json:"budget"`
		Message string `json:"message"`
		Token   string `json:"turnstile_token"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 64<<10)).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid request body")
		return
	}
	if req.Name == "" || req.Email == "" {
		respond.BadRequest(w, "name and email are required")
		return
	}
	if err := c.verify(r.Context(), req.Token, "contact"); err != nil {
		if errors.Is(err, turnstile.ErrRejected) {
			respond.BadRequest(w, "Verification failed. Complete a fresh security check and try again.")
		} else {
			respond.Error(w, http.StatusServiceUnavailable, "Verification is temporarily unavailable. Please try again later.")
		}
		return
	}
	l, err := c.svc.CreateLead(r.Context(), req.Name, req.Email, req.Company, req.Budget, req.Message)
	if err != nil {
		respond.Internal(w, "CRMCtrl.CreateLead", err)
		return
	}
	respond.Created(w, l)
}

func (c *CRMCtrl) ListLeads(w http.ResponseWriter, r *http.Request) {
	leads, err := c.svc.ListLeads(r.Context())
	if err != nil {
		respond.Internal(w, "CRMCtrl.ListLeads", err)
		return
	}
	respond.OK(w, leads)
}

func (c *CRMCtrl) GetLead(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid lead id")
		return
	}
	l, err := c.svc.GetLead(r.Context(), id)
	if err != nil {
		respond.NotFound(w, "lead not found")
		return
	}
	respond.OK(w, l)
}

func (c *CRMCtrl) UpdateLeadStatus(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid lead id")
		return
	}
	var req struct {
		Status string `json:"status"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid body")
		return
	}
	if err := c.svc.UpdateLeadStatus(r.Context(), id, req.Status); err != nil {
		respond.Internal(w, "CRMCtrl.UpdateLeadStatus", err)
		return
	}
	respond.OK(w, map[string]string{"status": "updated"})
}

func (c *CRMCtrl) MarkLeadWon(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid lead id")
		return
	}
	p, err := c.svc.MarkLeadWon(r.Context(), id)
	if err != nil {
		respond.Internal(w, "CRMCtrl.MarkLeadWon", err)
		return
	}
	respond.OK(w, map[string]any{"status": "won", "project": p})
}
