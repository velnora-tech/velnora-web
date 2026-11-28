package controller

import (
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
	"github.com/velnora/velnora-backend/internal/platform/middleware"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

func (c StaffWorkflow) CreateProjectBrief(w http.ResponseWriter, r *http.Request) {
	actor, _ := middleware.UserIDFromContext(r.Context())
	actorID := parseUserID(actor)
	if actorID <= 0 {
		respond.Error(w, http.StatusForbidden, "Sign in with a staff account to create a brief.")
		return
	}
	projectID, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var input struct {
		Title       string `json:"title"`
		Description string `json:"description"`
	}
	if err != nil || projectID <= 0 || json.NewDecoder(http.MaxBytesReader(w, r.Body, 64<<10)).Decode(&input) != nil {
		respond.BadRequest(w, "Invalid project or brief.")
		return
	}
	input.Title, input.Description = strings.TrimSpace(input.Title), strings.TrimSpace(input.Description)
	if input.Title == "" || input.Description == "" {
		respond.BadRequest(w, "Provide a title and client-facing requirements.")
		return
	}

	ctx := r.Context()
	tx, err := c.DB.Begin(ctx)
	if err != nil {
		respond.Internal(w, "CreateProjectBrief", err)
		return
	}
	defer tx.Rollback(ctx)

	var clientID *int64
	err = tx.QueryRow(ctx, "SELECT client_id FROM projects WHERE id=$1 FOR UPDATE", projectID).Scan(&clientID)
	if errors.Is(err, pgx.ErrNoRows) {
		respond.NotFound(w, "Project not found.")
		return
	}
	if err != nil {
		respond.Internal(w, "CreateProjectBrief", err)
		return
	}
	var activeClient bool
	err = tx.QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM users WHERE id=$1 AND role='client' AND removed_at IS NULL)", clientID).Scan(&activeClient)
	if err != nil {
		respond.Internal(w, "CreateProjectBrief", err)
		return
	}
	if !activeClient {
		respond.BadRequest(w, "Link an active client to the project first.")
		return
	}

	var briefID int64
	var status string
	err = tx.QueryRow(ctx, `
		INSERT INTO creative_requests (client_id, project_id, title, description, service_type, priority)
		SELECT $1, $2, $3, $4, 'Project requirements', 'medium'
		WHERE NOT EXISTS (SELECT 1 FROM creative_requests WHERE project_id=$2)
		RETURNING id, status`, *clientID, projectID, input.Title, input.Description).Scan(&briefID, &status)
	if errors.Is(err, pgx.ErrNoRows) {
		respond.Error(w, http.StatusConflict, "This project already has a brief. Open it in Creative briefs.")
		return
	}
	if err == nil {
		_, err = tx.Exec(ctx, `INSERT INTO creative_request_history (creative_request_id, status, changed_by, notes)
			VALUES ($1, $2, $3, 'Brief created by staff from project requirements.')`, briefID, status, actorID)
	}
	if err == nil {
		err = tx.Commit(ctx)
	}
	if err != nil {
		respond.Internal(w, "CreateProjectBrief", err)
		return
	}
	respond.Created(w, map[string]int64{"id": briefID})
}
