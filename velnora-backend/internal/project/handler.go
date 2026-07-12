package project

import (
    "encoding/json"
    "log"
    "net/http"
    "strconv"
    "time"

    "github.com/go-chi/chi/v5"
)

// RegisterRoutes registers project-related routes on the provided router.
func RegisterRoutes(r chi.Router, svc *Service) {
    r.Get("/projects", listProjectsHandler(svc))
    r.Get("/projects/{id}", getProjectHandler(svc))
    r.Post("/projects/{id}/tasks", addTaskHandler(svc))
    r.Patch("/tasks/{id}/status", updateTaskStatusHandler(svc))
    
    r.Post("/projects/{id}/brief", createClientBriefHandler(svc))
    r.Get("/projects/{id}/brief", getClientBriefHandler(svc))
    r.Post("/projects/{id}/kpis", addProjectKPIHandler(svc))
    r.Patch("/kpis/{id}", updateProjectKPIValueHandler(svc))
    r.Post("/projects/{id}/meetings", addMeetingNoteHandler(svc))
    r.Get("/projects/{id}/meetings", getMeetingNotesHandler(svc))
}

// @Summary      List all projects
// @Description  Retrieve all projects ordered by newest first
// @Tags         Projects
// @Produce      json
// @Success      200 {array} object "List of projects"
// @Failure      500 {string} string "Server error"
// @Router       /projects [get]
func listProjectsHandler(svc *Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        ps, err := svc.ListProjects(r.Context())
        if err != nil {
            log.Printf("listProjectsHandler: %v", err)
            http.Error(w, "server error", http.StatusInternalServerError)
            return
        }
        _ = json.NewEncoder(w).Encode(ps)
    }
}

// @Summary      Get project by ID
// @Description  Retrieve a specific project details
// @Tags         Projects
// @Produce      json
// @Param        id path integer true "Project ID"
// @Success      200 {object} object "Project details"
// @Failure      400 {string} string "Bad request"
// @Failure      404 {string} string "Not found"
// @Router       /projects/{id} [get]
func getProjectHandler(svc *Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        idStr := chi.URLParam(r, "id")
        id, err := strconv.ParseInt(idStr, 10, 64)
        if err != nil {
            log.Printf("getProjectHandler: invalid project ID: %v", err)
            http.Error(w, "bad id", http.StatusBadRequest)
            return
        }
        p, err := svc.GetProject(r.Context(), id)
        if err != nil {
            log.Printf("getProjectHandler: project not found: %v", err)
            http.Error(w, "not found", http.StatusNotFound)
            return
        }
        _ = json.NewEncoder(w).Encode(p)
    }
}

// @Summary      Add task to project
// @Description  Create a new task in a project with todo status
// @Tags         Projects
// @Accept       json
// @Produce      json
// @Param        id path integer true "Project ID"
// @Param        request body object true "Task details"
// @Success      201 {object} object "Task created"
// @Failure      400 {string} string "Bad request"
// @Failure      500 {string} string "Server error"
// @Router       /projects/{id}/tasks [post]
func addTaskHandler(svc *Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        idStr := chi.URLParam(r, "id")
        id, err := strconv.ParseInt(idStr, 10, 64)
        if err != nil {
            log.Printf("addTaskHandler: invalid project ID: %v", err)
            http.Error(w, "bad id", http.StatusBadRequest)
            return
        }
        var req struct{ Title string }
        if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
            log.Printf("addTaskHandler: JSON decode failed: %v", err)
            http.Error(w, "bad request", http.StatusBadRequest)
            return
        }
        t, err := svc.AddTask(r.Context(), id, req.Title)
        if err != nil {
            log.Printf("addTaskHandler: service call failed: %v", err)
            http.Error(w, "server error", http.StatusInternalServerError)
            return
        }
        w.WriteHeader(http.StatusCreated)
        _ = json.NewEncoder(w).Encode(t)
    }
}

// @Summary      Update task status
// @Description  Update task status (todo/in_progress/done)
// @Tags         Projects
// @Accept       json
// @Produce      json
// @Param        id path integer true "Task ID"
// @Param        request body object true "Status to set"
// @Success      200
// @Failure      400 {string} string "Bad request"
// @Failure      500 {string} string "Server error"
// @Router       /tasks/{id}/status [patch]
func updateTaskStatusHandler(svc *Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        idStr := chi.URLParam(r, "id")
        id, err := strconv.ParseInt(idStr, 10, 64)
        if err != nil {
            log.Printf("updateTaskStatusHandler: invalid task ID: %v", err)
            http.Error(w, "bad id", http.StatusBadRequest)
            return
        }
        var req struct{ Status string }
        if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
            log.Printf("updateTaskStatusHandler: JSON decode failed: %v", err)
            http.Error(w, "bad request", http.StatusBadRequest)
            return
        }
        if err := svc.UpdateTaskStatus(r.Context(), id, req.Status); err != nil {
            log.Printf("updateTaskStatusHandler: service call failed: %v", err)
            http.Error(w, "server error", http.StatusInternalServerError)
            return
        }
        w.WriteHeader(http.StatusOK)
    }
}

// @Summary      Create client brief
// @Description  Submit or update onboarding brief responses for a project
// @Tags         Projects
// @Accept       json
// @Produce      json
// @Param        id path integer true "Project ID"
// @Param        request body object true "Brief details"
// @Success      201 {object} ClientBrief
// @Failure      400 {string} string "Bad request"
// @Failure      500 {string} string "Server error"
// @Router       /projects/{id}/brief [post]
func createClientBriefHandler(svc *Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        idStr := chi.URLParam(r, "id")
        projectID, err := strconv.ParseInt(idStr, 10, 64)
        if err != nil {
            log.Printf("createClientBriefHandler: invalid project ID: %v", err)
            http.Error(w, "bad id", http.StatusBadRequest)
            return
        }
        var req struct {
            DiscoveryNotes       string `json:"discovery_notes"`
            CompetitorAnalysis   string `json:"competitor_analysis"`
            AudienceProfile      string `json:"audience_profile"`
            PositioningStatement string `json:"positioning_statement"`
        }
        if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
            log.Printf("createClientBriefHandler: JSON decode failed: %v", err)
            http.Error(w, "bad request", http.StatusBadRequest)
            return
        }
        cb, err := svc.CreateClientBrief(r.Context(), projectID, req.DiscoveryNotes, req.CompetitorAnalysis, req.AudienceProfile, req.PositioningStatement)
        if err != nil {
            log.Printf("createClientBriefHandler: service call failed: %v", err)
            http.Error(w, "server error", http.StatusInternalServerError)
            return
        }
        w.WriteHeader(http.StatusCreated)
        _ = json.NewEncoder(w).Encode(cb)
    }
}

// @Summary      Get client brief
// @Description  Retrieve onboarding brief responses for a project
// @Tags         Projects
// @Produce      json
// @Param        id path integer true "Project ID"
// @Success      200 {object} ClientBrief
// @Failure      400 {string} string "Bad request"
// @Failure      404 {string} string "Not found"
// @Router       /projects/{id}/brief [get]
func getClientBriefHandler(svc *Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        idStr := chi.URLParam(r, "id")
        projectID, err := strconv.ParseInt(idStr, 10, 64)
        if err != nil {
            log.Printf("getClientBriefHandler: invalid project ID: %v", err)
            http.Error(w, "bad id", http.StatusBadRequest)
            return
        }
        cb, err := svc.GetClientBrief(r.Context(), projectID)
        if err != nil {
            log.Printf("getClientBriefHandler: brief not found: %v", err)
            http.Error(w, "not found", http.StatusNotFound)
            return
        }
        _ = json.NewEncoder(w).Encode(cb)
    }
}

// @Summary      Add project KPI
// @Description  Add a campaign metrics tracker to a project
// @Tags         Projects
// @Accept       json
// @Produce      json
// @Param        id path integer true "Project ID"
// @Param        request body object true "KPI details"
// @Success      201 {object} ProjectKPI
// @Failure      400 {string} string "Bad request"
// @Failure      500 {string} string "Server error"
// @Router       /projects/{id}/kpis [post]
func addProjectKPIHandler(svc *Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        idStr := chi.URLParam(r, "id")
        projectID, err := strconv.ParseInt(idStr, 10, 64)
        if err != nil {
            log.Printf("addProjectKPIHandler: invalid project ID: %v", err)
            http.Error(w, "bad id", http.StatusBadRequest)
            return
        }
        var req struct {
            Name        string  `json:"name"`
            TargetValue float64 `json:"target_value"`
            Unit        string  `json:"unit"`
        }
        if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
            log.Printf("addProjectKPIHandler: JSON decode failed: %v", err)
            http.Error(w, "bad request", http.StatusBadRequest)
            return
        }
        k, err := svc.AddProjectKPI(r.Context(), projectID, req.Name, req.TargetValue, req.Unit)
        if err != nil {
            log.Printf("addProjectKPIHandler: service call failed: %v", err)
            http.Error(w, "server error", http.StatusInternalServerError)
            return
        }
        w.WriteHeader(http.StatusCreated)
        _ = json.NewEncoder(w).Encode(k)
    }
}

// @Summary      Update project KPI value
// @Description  Update the current progress value of a KPI
// @Tags         Projects
// @Accept       json
// @Produce      json
// @Param        id path integer true "KPI ID"
// @Param        request body object true "New value"
// @Success      200
// @Failure      400 {string} string "Bad request"
// @Failure      500 {string} string "Server error"
// @Router       /kpis/{id} [patch]
func updateProjectKPIValueHandler(svc *Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        idStr := chi.URLParam(r, "id")
        kpiID, err := strconv.ParseInt(idStr, 10, 64)
        if err != nil {
            log.Printf("updateProjectKPIValueHandler: invalid KPI ID: %v", err)
            http.Error(w, "bad id", http.StatusBadRequest)
            return
        }
        var req struct {
            CurrentValue float64 `json:"current_value"`
        }
        if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
            log.Printf("updateProjectKPIValueHandler: JSON decode failed: %v", err)
            http.Error(w, "bad request", http.StatusBadRequest)
            return
        }
        if err := svc.UpdateProjectKPIValue(r.Context(), kpiID, req.CurrentValue); err != nil {
            log.Printf("updateProjectKPIValueHandler: service call failed: %v", err)
            http.Error(w, "server error", http.StatusInternalServerError)
            return
        }
        w.WriteHeader(http.StatusOK)
    }
}

// @Summary      Add meeting note
// @Description  Log a new meeting note for a project
// @Tags         Projects
// @Accept       json
// @Produce      json
// @Param        id path integer true "Project ID"
// @Param        request body object true "Meeting details"
// @Success      201 {object} MeetingNote
// @Failure      400 {string} string "Bad request"
// @Failure      500 {string} string "Server error"
// @Router       /projects/{id}/meetings [post]
func addMeetingNoteHandler(svc *Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        idStr := chi.URLParam(r, "id")
        projectID, err := strconv.ParseInt(idStr, 10, 64)
        if err != nil {
            log.Printf("addMeetingNoteHandler: invalid project ID: %v", err)
            http.Error(w, "bad id", http.StatusBadRequest)
            return
        }
        var req struct {
            Title       string    `json:"title"`
            Summary     string    `json:"summary"`
            ActionItems []string  `json:"action_items"`
            ScheduledAt time.Time `json:"scheduled_at"`
        }
        if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
            log.Printf("addMeetingNoteHandler: JSON decode failed: %v", err)
            http.Error(w, "bad request", http.StatusBadRequest)
            return
        }
        mn, err := svc.AddMeetingNote(r.Context(), projectID, req.Title, req.Summary, req.ActionItems, req.ScheduledAt)
        if err != nil {
            log.Printf("addMeetingNoteHandler: service call failed: %v", err)
            http.Error(w, "server error", http.StatusInternalServerError)
            return
        }
        w.WriteHeader(http.StatusCreated)
        _ = json.NewEncoder(w).Encode(mn)
    }
}

// @Summary      List meeting notes
// @Description  Retrieve all meetings logged for a project
// @Tags         Projects
// @Produce      json
// @Param        id path integer true "Project ID"
// @Success      200 {array} MeetingNote
// @Failure      400 {string} string "Bad request"
// @Failure      500 {string} string "Server error"
// @Router       /projects/{id}/meetings [get]
func getMeetingNotesHandler(svc *Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        idStr := chi.URLParam(r, "id")
        projectID, err := strconv.ParseInt(idStr, 10, 64)
        if err != nil {
            log.Printf("getMeetingNotesHandler: invalid project ID: %v", err)
            http.Error(w, "bad id", http.StatusBadRequest)
            return
        }
        mns, err := svc.GetMeetingNotes(r.Context(), projectID)
        if err != nil {
            log.Printf("getMeetingNotesHandler: service call failed: %v", err)
            http.Error(w, "server error", http.StatusInternalServerError)
            return
        }
        _ = json.NewEncoder(w).Encode(mns)
    }
}

