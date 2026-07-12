package controller

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

type SupportCtrl struct {
	svc domain.SupportService
}

func NewSupportCtrl(svc domain.SupportService) *SupportCtrl {
	return &SupportCtrl{svc: svc}
}

func (c *SupportCtrl) CreateTicket(w http.ResponseWriter, r *http.Request) {
	var req struct {
		ProjectID int64  `json:"project_id"`
		Subject   string `json:"subject"`
		CreatedBy int64  `json:"created_by"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid request body")
		return
	}
	t, err := c.svc.CreateTicket(r.Context(), req.ProjectID, req.Subject, req.CreatedBy)
	if err != nil {
		respond.Internal(w, "SupportCtrl.CreateTicket", err)
		return
	}
	respond.Created(w, t)
}

func (c *SupportCtrl) GetTicket(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid ticket id")
		return
	}
	t, err := c.svc.GetTicket(r.Context(), id)
	if err != nil {
		respond.NotFound(w, "ticket not found")
		return
	}
	respond.OK(w, t)
}

func (c *SupportCtrl) ListTickets(w http.ResponseWriter, r *http.Request) {
	projectIDStr := r.URL.Query().Get("project_id")
	if projectIDStr == "" {
		respond.BadRequest(w, "project_id query param is required")
		return
	}
	projectID, err := strconv.ParseInt(projectIDStr, 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid project id")
		return
	}
	tickets, err := c.svc.ListTicketsByProject(r.Context(), projectID)
	if err != nil {
		respond.Internal(w, "SupportCtrl.ListTickets", err)
		return
	}
	respond.OK(w, tickets)
}

func (c *SupportCtrl) UpdateTicketStatus(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid ticket id")
		return
	}
	var req struct {
		Status string `json:"status"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid body")
		return
	}
	if err := c.svc.UpdateTicketStatus(r.Context(), id, req.Status); err != nil {
		respond.Internal(w, "SupportCtrl.UpdateTicketStatus", err)
		return
	}
	respond.OK(w, map[string]string{"status": "updated"})
}

func (c *SupportCtrl) AddMessage(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid ticket id")
		return
	}
	var req struct {
		SenderID int64  `json:"sender_id"`
		Message  string `json:"message"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid request body")
		return
	}
	m, err := c.svc.AddMessage(r.Context(), id, req.SenderID, req.Message)
	if err != nil {
		respond.Internal(w, "SupportCtrl.AddMessage", err)
		return
	}
	respond.Created(w, m)
}

func (c *SupportCtrl) ListMessages(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid ticket id")
		return
	}
	messages, err := c.svc.ListMessages(r.Context(), id)
	if err != nil {
		respond.Internal(w, "SupportCtrl.ListMessages", err)
		return
	}
	respond.OK(w, messages)
}
