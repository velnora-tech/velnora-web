package controller

import (
	"encoding/json"
	"net/http"
	"time"

	"github.com/velnora/velnora-backend/internal/platform/respond"
)

func (c StaffWorkflow) ClientNotifications(w http.ResponseWriter, r *http.Request) {
	client, _ := staffActor(r)
	ctx := r.Context()
	rows, err := c.DB.Query(ctx, `
		SELECT n.id, n.title, n.message, n.created_at, n.read_at IS NOT NULL
		FROM client_notifications n
		LEFT JOIN projects p ON p.id = n.project_id
		LEFT JOIN creative_requests b ON b.id = n.brief_id
		WHERE n.client_id = $1 AND COALESCE(p.client_id, b.client_id) = $1
		ORDER BY n.id DESC LIMIT 30`, client)
	if err != nil {
		respond.Internal(w, "Load client notifications", err)
		return
	}
	defer rows.Close()

	type notification struct {
		ID        int64     `json:"id"`
		Title     string    `json:"title"`
		Message   string    `json:"message"`
		CreatedAt time.Time `json:"created_at"`
		Read      bool      `json:"read"`
	}
	items := make([]notification, 0, 30)
	for rows.Next() {
		var item notification
		if err := rows.Scan(&item.ID, &item.Title, &item.Message, &item.CreatedAt, &item.Read); err != nil {
			respond.Internal(w, "Read client notification", err)
			return
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		respond.Internal(w, "Read client notifications", err)
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	respond.OK(w, items)
}

func (c StaffWorkflow) ReadClientNotifications(w http.ResponseWriter, r *http.Request) {
	client, _ := staffActor(r)
	var input struct {
		ThroughID int64 `json:"through_id"`
	}
	if json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&input) != nil || input.ThroughID <= 0 {
		respond.BadRequest(w, "Invalid notification ID.")
		return
	}
	_, err := c.DB.Exec(r.Context(), `
		UPDATE client_notifications SET read_at = now()
		WHERE client_id = $1 AND id <= $2 AND read_at IS NULL`, client, input.ThroughID)
	if err != nil {
		respond.Internal(w, "Mark client notifications read", err)
		return
	}
	respond.OK(w, map[string]bool{"saved": true})
}
