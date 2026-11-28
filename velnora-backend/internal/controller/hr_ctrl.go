package controller

import (
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/middleware"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

type HRCtrl struct {
	svc domain.HRService
}

func NewHRCtrl(svc domain.HRService) *HRCtrl {
	return &HRCtrl{svc: svc}
}

func hrUserID(w http.ResponseWriter, r *http.Request) (int64, bool) {
	value, _ := middleware.UserIDFromContext(r.Context())
	id, ok := value.(int64)
	if !ok || id <= 0 {
		respond.Unauthorized(w, "invalid user session")
		return 0, false
	}
	return id, true
}

func (c *HRCtrl) CheckIn(w http.ResponseWriter, r *http.Request) {
	userID, ok := hrUserID(w, r)
	if !ok {
		return
	}
	if err := c.svc.CheckIn(r.Context(), userID); err != nil {
		respond.Internal(w, "HRCtrl.CheckIn", err)
		return
	}
	respond.OK(w, map[string]string{"status": "checked_in"})
}

func (c *HRCtrl) CheckOut(w http.ResponseWriter, r *http.Request) {
	userID, ok := hrUserID(w, r)
	if !ok {
		return
	}
	if err := c.svc.CheckOut(r.Context(), userID); err != nil {
		respond.Internal(w, "HRCtrl.CheckOut", err)
		return
	}
	respond.OK(w, map[string]string{"status": "checked_out"})
}

func (c *HRCtrl) GetAttendance(w http.ResponseWriter, r *http.Request) {
	userID, ok := hrUserID(w, r)
	if !ok {
		return
	}
	if requested := r.URL.Query().Get("user_id"); requested != "" {
		id, err := strconv.ParseInt(requested, 10, 64)
		if err != nil || id <= 0 {
			respond.BadRequest(w, "invalid user id")
			return
		}
		role, _ := middleware.RoleFromContext(r.Context())
		if id != userID && role != "admin" && role != "hr" {
			respond.Error(w, http.StatusForbidden, "you can only view your own attendance")
			return
		}
		userID = id
	}
	attendance, err := c.svc.GetAttendance(r.Context(), userID)
	if err != nil {
		respond.Internal(w, "HRCtrl.GetAttendance", err)
		return
	}
	respond.OK(w, attendance)
}

func (c *HRCtrl) GetTeamAttendanceDay(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()
	start, startErr := time.Parse(time.RFC3339, query.Get("start"))
	end, endErr := time.Parse(time.RFC3339, query.Get("end"))
	if startErr != nil || endErr != nil || !end.After(start) || end.Sub(start) > 26*time.Hour {
		respond.BadRequest(w, "Choose a valid attendance date.")
		return
	}
	records, err := c.svc.GetTeamAttendanceDay(r.Context(), start, end)
	if err != nil {
		respond.Internal(w, "Get team attendance", err)
		return
	}
	respond.OK(w, records)
}

func (c *HRCtrl) RequestLeave(w http.ResponseWriter, r *http.Request) {
	userID, ok := hrUserID(w, r)
	if !ok {
		return
	}
	var req domain.LeaveRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid request body")
		return
	}
	start, startErr := time.Parse(time.DateOnly, req.StartDate)
	end, endErr := time.Parse(time.DateOnly, req.EndDate)
	if startErr != nil || endErr != nil || end.Before(start) {
		respond.BadRequest(w, "enter a valid leave date range")
		return
	}
	req.LeaveType = strings.TrimSpace(req.LeaveType)
	req.Reason = strings.TrimSpace(req.Reason)
	if req.LeaveType == "" || req.Reason == "" || len([]rune(req.Reason)) > 1000 {
		respond.BadRequest(w, "enter a leave type and a reason of up to 1000 characters")
		return
	}
	req.UserID = userID
	req.Status = "pending"
	if err := c.svc.RequestLeave(r.Context(), &req); err != nil {
		respond.Internal(w, "HRCtrl.RequestLeave", err)
		return
	}
	respond.Created(w, req)
}

func (c *HRCtrl) GetLeaveRequests(w http.ResponseWriter, r *http.Request) {
	userID, ok := hrUserID(w, r)
	if !ok {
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
	if req.Status != "approved" && req.Status != "rejected" {
		respond.BadRequest(w, "choose approved or rejected")
		return
	}
	if err := c.svc.UpdateLeaveStatus(r.Context(), id, req.Status); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			respond.Error(w, http.StatusConflict, "this leave request is no longer pending")
			return
		}
		respond.Internal(w, "HRCtrl.UpdateLeaveStatus", err)
		return
	}
	respond.OK(w, map[string]string{"status": "updated"})
}
