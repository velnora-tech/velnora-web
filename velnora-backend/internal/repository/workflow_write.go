package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type workflowContextKey struct{}

// WithWorkflowEvents marks an authenticated admin request for Discord delivery.
func WithWorkflowEvents(ctx context.Context) context.Context {
	return context.WithValue(ctx, workflowContextKey{}, true)
}

type workflowDB interface {
	Exec(context.Context, string, ...any) (pgconn.CommandTag, error)
	QueryRow(context.Context, string, ...any) pgx.Row
}

// Keep the change and its outbox event in the same transaction.
func workflowWrite(ctx context.Context, pool *pgxpool.Pool, write func(workflowDB) error) error {
	if enabled, _ := ctx.Value(workflowContextKey{}).(bool); !enabled {
		return write(pool)
	}
	return pgx.BeginFunc(ctx, pool, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, `SET LOCAL velnora.discord_workflow = 'on'`); err != nil {
			return fmt.Errorf("enable workflow events: %w", err)
		}
		return write(tx)
	})
}

func workflowExec(ctx context.Context, pool *pgxpool.Pool, query string, args ...any) error {
	return workflowWrite(ctx, pool, func(db workflowDB) error {
		_, err := db.Exec(ctx, query, args...)
		return err
	})
}
