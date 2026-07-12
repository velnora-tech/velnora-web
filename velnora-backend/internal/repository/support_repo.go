package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/velnora/velnora-backend/internal/domain"
)

// SupportRepo implements domain.SupportRepository using PostgreSQL.
type SupportRepo struct{ pool *pgxpool.Pool }

func NewSupportRepo(pool *pgxpool.Pool) *SupportRepo { return &SupportRepo{pool: pool} }

func (r *SupportRepo) CreateTicket(ctx context.Context, t *domain.SupportTicket) error {
	return r.pool.QueryRow(ctx, `
		INSERT INTO support_tickets (project_id, subject, status, created_by)
		VALUES ($1, $2, $3, $4)
		RETURNING id, created_at
	`, t.ProjectID, t.Subject, t.Status, t.CreatedBy).Scan(&t.ID, &t.CreatedAt)
}

func (r *SupportRepo) GetTicket(ctx context.Context, id int64) (*domain.SupportTicket, error) {
	t := &domain.SupportTicket{}
	err := r.pool.QueryRow(ctx, `
		SELECT id, project_id, subject, status, created_by, created_at
		FROM support_tickets WHERE id = $1
	`, id).Scan(&t.ID, &t.ProjectID, &t.Subject, &t.Status, &t.CreatedBy, &t.CreatedAt)
	if err != nil {
		return nil, fmt.Errorf("get ticket: %w", err)
	}
	return t, nil
}

func (r *SupportRepo) ListTicketsByProject(ctx context.Context, projectID int64) ([]*domain.SupportTicket, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, project_id, subject, status, created_by, created_at
		FROM support_tickets WHERE project_id = $1 ORDER BY created_at DESC
	`, projectID)
	if err != nil {
		return nil, fmt.Errorf("list tickets: %w", err)
	}
	defer rows.Close()
	var out []*domain.SupportTicket
	for rows.Next() {
		t := &domain.SupportTicket{}
		if err := rows.Scan(&t.ID, &t.ProjectID, &t.Subject, &t.Status, &t.CreatedBy, &t.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan ticket: %w", err)
		}
		out = append(out, t)
	}
	return out, nil
}

func (r *SupportRepo) UpdateTicketStatus(ctx context.Context, id int64, status string) error {
	_, err := r.pool.Exec(ctx, `UPDATE support_tickets SET status = $1 WHERE id = $2`, status, id)
	return err
}

func (r *SupportRepo) CreateMessage(ctx context.Context, m *domain.TicketMessage) error {
	return r.pool.QueryRow(ctx, `
		INSERT INTO ticket_messages (ticket_id, sender_id, message)
		VALUES ($1, $2, $3)
		RETURNING id, created_at
	`, m.TicketID, m.SenderID, m.Message).Scan(&m.ID, &m.CreatedAt)
}

func (r *SupportRepo) ListMessagesByTicket(ctx context.Context, ticketID int64) ([]*domain.TicketMessage, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, ticket_id, sender_id, message, created_at
		FROM ticket_messages WHERE ticket_id = $1 ORDER BY created_at ASC
	`, ticketID)
	if err != nil {
		return nil, fmt.Errorf("list messages: %w", err)
	}
	defer rows.Close()
	var out []*domain.TicketMessage
	for rows.Next() {
		m := &domain.TicketMessage{}
		if err := rows.Scan(&m.ID, &m.TicketID, &m.SenderID, &m.Message, &m.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan message: %w", err)
		}
		out = append(out, m)
	}
	return out, nil
}

var _ domain.SupportRepository = (*SupportRepo)(nil)
