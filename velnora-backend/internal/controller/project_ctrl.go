package controller

import (
	"encoding/json"
	"net/http"
	"strconv"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/middleware"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

type ProjectCtrl struct {
	svc domain.ProjectService
}

func NewProjectCtrl(svc domain.ProjectService) *ProjectCtrl {
	return &ProjectCtrl{svc: svc}
}

func (c *ProjectCtrl) CreateProject(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Name         string     `json:"name"`
		ClientID     int64      `json:"client_id"`
		Budget       string     `json:"budget"`
		Requirements string     `json:"requirements"`
		DeliveryDate *time.Time `json:"delivery_date"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid request body")
		return
	}

	// Overwrite client_id to the logged-in user id if the user has role 'client'
	uidVal, hasUid := middleware.UserIDFromContext(r.Context())
	role, hasRole := middleware.RoleFromContext(r.Context())
	if hasUid && hasRole && role == "client" {
		var uid int64
		switch v := uidVal.(type) {
		case int64:
			uid = v
		case string:
			uid, _ = strconv.ParseInt(v, 10, 64)
		}
		req.ClientID = uid
	}

	p, err := c.svc.CreateProject(r.Context(), req.ClientID, req.Name, req.Budget, req.Requirements, req.DeliveryDate)
	if err != nil {
		respond.Internal(w, "ProjectCtrl.CreateProject", err)
		return
	}
	respond.Created(w, p)
}

func (c *ProjectCtrl) ListProjects(w http.ResponseWriter, r *http.Request) {
	ps, err := c.svc.ListProjects(r.Context())
	if err != nil {
		respond.Internal(w, "ProjectCtrl.ListProjects", err)
		return
	}

	// Filter projects based on logged-in user role & ID
	uidVal, hasUid := middleware.UserIDFromContext(r.Context())
	role, hasRole := middleware.RoleFromContext(r.Context())

	if hasUid && hasRole {
		var uid int64
		switch v := uidVal.(type) {
		case int64:
			uid = v
		case string:
			uid, _ = strconv.ParseInt(v, 10, 64)
		}

		filtered := []*domain.Project{}
		for _, p := range ps {
			if role == "client" {
				// Clients see only their own projects
				if p.ClientID != nil && *p.ClientID == uid {
					filtered = append(filtered, p)
				}
			} else if role == "employee" {
				// Employees see projects assigned to them
				if p.AssignedTo != nil && *p.AssignedTo == uid {
					filtered = append(filtered, p)
				}
			} else {
				// Admins see all projects
				filtered = append(filtered, p)
			}
		}
		respond.OK(w, filtered)
		return
	}

	respond.OK(w, ps)
}

func (c *ProjectCtrl) UpdateProject(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid project id")
		return
	}
	var req struct {
		Name              string     `json:"name"`
		Phase             string     `json:"phase"`
		Status            string     `json:"status"`
		Budget            string     `json:"budget"`
		Requirements      string     `json:"requirements"`
		DeliveryDate      *time.Time `json:"delivery_date"`
		AssignedTo        *int64     `json:"assigned_to"`
		VerificationPhase int        `json:"verification_phase"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid request body")
		return
	}
	p, err := c.svc.UpdateProject(r.Context(), id, req.Name, req.Phase, req.Status, req.Budget, req.Requirements, req.DeliveryDate, req.AssignedTo, req.VerificationPhase)
	if err != nil {
		respond.Internal(w, "ProjectCtrl.UpdateProject", err)
		return
	}
	respond.OK(w, p)
}

func (c *ProjectCtrl) DeleteProject(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil || id <= 0 {
		respond.BadRequest(w, "invalid project id")
		return
	}
	deleted, err := c.svc.DeleteProject(r.Context(), id)
	if err != nil {
		respond.Internal(w, "ProjectCtrl.DeleteProject", err)
		return
	}
	if !deleted {
		respond.NotFound(w, "project not found")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (c *ProjectCtrl) GetProject(w http.ResponseWriter, r *http.Request) {
	if project := c.readableProject(w, r); project != nil {
		respond.OK(w, project)
	}
}

func (c *ProjectCtrl) readableProject(w http.ResponseWriter, r *http.Request) *domain.Project {
	sub, _ := middleware.UserIDFromContext(r.Context())
	userID, ok := sub.(int64)
	role, _ := middleware.RoleFromContext(r.Context())
	if !ok {
		respond.Unauthorized(w, "Sign in to view this project.")
		return nil
	}
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid project id")
		return nil
	}
	p, err := c.svc.GetProject(r.Context(), id)
	if err != nil ||
		(role != "admin" && role != "team" &&
			!(role == "client" && p.ClientID != nil && *p.ClientID == userID) &&
			!(role == "employee" && p.AssignedTo != nil && *p.AssignedTo == userID)) {
		respond.NotFound(w, "project not found")
		return nil
	}
	return p
}

func (c *ProjectCtrl) ListTasks(w http.ResponseWriter, r *http.Request) {
	project := c.readableProject(w, r)
	if project == nil {
		return
	}
	tasks, err := c.svc.ListTasks(r.Context(), project.ID)
	if err != nil {
		respond.Internal(w, "List project tasks", err)
		return
	}
	respond.OK(w, tasks)
}

func (c *ProjectCtrl) ListKPIs(w http.ResponseWriter, r *http.Request) {
	project := c.readableProject(w, r)
	if project == nil {
		return
	}
	kpis, err := c.svc.GetProjectKPIs(r.Context(), project.ID)
	if err != nil {
		respond.Internal(w, "List project KPIs", err)
		return
	}
	respond.OK(w, kpis)
}

func (c *ProjectCtrl) AddTask(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid project id")
		return
	}
	var req struct{ Title string }
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid body")
		return
	}
	t, err := c.svc.AddTask(r.Context(), id, req.Title)
	if err != nil {
		respond.Internal(w, "ProjectCtrl.AddTask", err)
		return
	}
	respond.Created(w, t)
}

func (c *ProjectCtrl) UpdateTaskStatus(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid task id")
		return
	}
	var req struct{ Status string }
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid body")
		return
	}
	if err := c.svc.UpdateTaskStatus(r.Context(), id, req.Status); err != nil {
		respond.Internal(w, "ProjectCtrl.UpdateTaskStatus", err)
		return
	}
	respond.OK(w, map[string]string{"status": "updated"})
}

func (c *ProjectCtrl) CreateClientBrief(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid project id")
		return
	}
	var req struct {
		DiscoveryNotes       string `json:"discovery_notes"`
		CompetitorAnalysis   string `json:"competitor_analysis"`
		AudienceProfile      string `json:"audience_profile"`
		PositioningStatement string `json:"positioning_statement"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid body")
		return
	}
	cb, err := c.svc.CreateClientBrief(r.Context(), id, req.DiscoveryNotes, req.CompetitorAnalysis, req.AudienceProfile, req.PositioningStatement)
	if err != nil {
		respond.Internal(w, "ProjectCtrl.CreateClientBrief", err)
		return
	}
	respond.Created(w, cb)
}

func (c *ProjectCtrl) GetClientBrief(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid project id")
		return
	}
	cb, err := c.svc.GetClientBrief(r.Context(), id)
	if err != nil {
		respond.NotFound(w, "brief not found")
		return
	}
	respond.OK(w, cb)
}

func (c *ProjectCtrl) AddProjectKPI(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid project id")
		return
	}
	var req struct {
		Name        string  `json:"name"`
		TargetValue float64 `json:"target_value"`
		Unit        string  `json:"unit"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid body")
		return
	}
	k, err := c.svc.AddProjectKPI(r.Context(), id, req.Name, req.TargetValue, req.Unit)
	if err != nil {
		respond.Internal(w, "ProjectCtrl.AddProjectKPI", err)
		return
	}
	respond.Created(w, k)
}

func (c *ProjectCtrl) UpdateProjectKPIValue(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid kpi id")
		return
	}
	var req struct {
		CurrentValue float64 `json:"current_value"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid body")
		return
	}
	if err := c.svc.UpdateProjectKPIValue(r.Context(), id, req.CurrentValue); err != nil {
		respond.Internal(w, "ProjectCtrl.UpdateProjectKPIValue", err)
		return
	}
	respond.OK(w, map[string]string{"status": "updated"})
}

func (c *ProjectCtrl) AddMeetingNote(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid project id")
		return
	}
	var req struct {
		Title       string    `json:"title"`
		Summary     string    `json:"summary"`
		ActionItems []string  `json:"action_items"`
		ScheduledAt time.Time `json:"scheduled_at"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid body")
		return
	}
	mn, err := c.svc.AddMeetingNote(r.Context(), id, req.Title, req.Summary, req.ActionItems, req.ScheduledAt)
	if err != nil {
		respond.Internal(w, "ProjectCtrl.AddMeetingNote", err)
		return
	}
	respond.Created(w, mn)
}

func (c *ProjectCtrl) GetMeetingNotes(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid project id")
		return
	}
	mns, err := c.svc.GetMeetingNotes(r.Context(), id)
	if err != nil {
		respond.Internal(w, "ProjectCtrl.GetMeetingNotes", err)
		return
	}
	respond.OK(w, mns)
}
