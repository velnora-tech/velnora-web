package repository

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type WorkflowEvent struct {
	ID        int64
	Entity    string
	EntityID  int64
	ProjectID *int64
	Action    string
	Before    map[string]any
	After     map[string]any
	CreatedAt time.Time
}

// DeliverWorkflowEvent claims one event. A failed delivery remains in the outbox.
// The claim lasts until the bounded delivery attempt finishes, even with multiple workers.
func DeliverWorkflowEvent(ctx context.Context, pool *pgxpool.Pool, deliver func(context.Context, WorkflowEvent) time.Duration) (bool, time.Duration, error) {
	var found bool
	var delay time.Duration
	err := pgx.BeginFunc(ctx, pool, func(tx pgx.Tx) error {
		var event WorkflowEvent
		var attempts int
		err := tx.QueryRow(ctx, `
			SELECT id, entity, entity_id, project_id, action, before_state, after_state, created_at, attempts
			FROM discord_workflow_outbox WHERE available_at <= now()
			ORDER BY available_at, id LIMIT 1 FOR UPDATE SKIP LOCKED
		`).Scan(&event.ID, &event.Entity, &event.EntityID, &event.ProjectID, &event.Action,
			&event.Before, &event.After, &event.CreatedAt, &attempts)
		if errors.Is(err, pgx.ErrNoRows) {
			return nil
		}
		if err != nil {
			return err
		}
		found = true
		delay = deliver(ctx, event)
		if delay == 0 {
			_, err = tx.Exec(ctx, `DELETE FROM discord_workflow_outbox WHERE id = $1`, event.ID)
			return err
		}
		backoff := time.Second * time.Duration(2<<min(attempts, 10))
		nextAttempt := max(delay, backoff)
		_, err = tx.Exec(ctx, `
			UPDATE discord_workflow_outbox
			SET attempts = attempts + 1, available_at = now() + make_interval(secs => $2)
			WHERE id = $1
		`, event.ID, nextAttempt.Seconds())
		return err
	})
	return found, delay, err
}
