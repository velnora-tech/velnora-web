package controller

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

type HRCtrl struct {
	svc domain.HRService
}

func NewHRCtrl(svc domain.HRService) *HRCtrl {
	return &HRCtrl{svc: svc}
}

func (c *HRCtrl) CheckIn(w http.ResponseWriter, r *http.Request) {
	var req struct {
		UserID int64 `json:"user_id"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid request body")
		return
	}
	if err := c.svc.CheckIn(r.Context(), req.UserID); err != nil {
		respond.Internal(w, "HRCtrl.CheckIn", err)
		return
	}
	respond.OK(w, map[string]string{"status": "checked_in"})
}

func (c *HRCtrl) CheckOut(w http.ResponseWriter, r *http.Request) {
	var req struct {
		UserID int64 `json:"user_id"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid request body")
		return
	}
	if err := c.svc.CheckOut(r.Context(), req.UserID); err != nil {
		respond.Internal(w, "HRCtrl.CheckOut", err)
		return
	}
	respond.OK(w, map[string]string{"status": "checked_out"})
}

func (c *HRCtrl) GetAttendance(w http.ResponseWriter, r *http.Request) {
	userIDStr := r.URL.Query().Get("user_id")
	if userIDStr == "" {
		respond.BadRequest(w, "user_id query param is required")
		return
	}
	userID, err := strconv.ParseInt(userIDStr, 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid user id")
		return
	}
	attendance, err := c.svc.GetAttendance(r.Context(), userID)
	if err != nil {
		respond.Internal(w, "HRCtrl.GetAttendance", err)
		return
	}
	respond.OK(w, attendance)
}

func (c *HRCtrl) RequestLeave(w http.ResponseWriter, r *http.Request) {
	var req domain.LeaveRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid request body")
		return
	}
	if err := c.svc.RequestLeave(r.Context(), &req); err != nil {
		respond.Internal(w, "HRCtrl.RequestLeave", err)
		return
	}
	respond.Created(w, req)
}

func (c *HRCtrl) GetLeaveRequests(w http.ResponseWriter, r *http.Request) {
	userIDStr := r.URL.Query().Get("user_id")
	if userIDStr == "" {
		respond.BadRequest(w, "user_id query param is required")
		return
	}
	userID, err := strconv.ParseInt(userIDStr, 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid user id")
		return
	}
	reqs, err := c.svc.GetLeaveRequests(r.Context(), userID)
	if err != nil {
		respond.Internal(w, "HRCtrl.GetLeaveRequests", err)
		return
	}
	respond.OK(w, reqs)
}

func (c *HRCtrl) GetAllLeaveRequests(w http.ResponseWriter, r *http.Request) {
	reqs, err := c.svc.GetAllLeaveRequests(r.Context())
	if err != nil {
		respond.Internal(w, "HRCtrl.GetAllLeaveRequests", err)
		return
	}
	respond.OK(w, reqs)
}

func (c *HRCtrl) UpdateLeaveStatus(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid leave request id")
		return
	}
	var req struct {
		Status string `json:"status"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid body")
		return
	}
	if err := c.svc.UpdateLeaveStatus(r.Context(), id, req.Status); err != nil {
		respond.Internal(w, "HRCtrl.UpdateLeaveStatus", err)
		return
	}
	respond.OK(w, map[string]string{"status": "updated"})
}
