package support

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
)

// Repository provides DB access for support tickets and messages.
type Repository struct {
	pool *pgxpool.Pool
}

// NewRepository creates a new support repository.
func NewRepository(pool *pgxpool.Pool) *Repository {
	return &Repository{pool: pool}
}

// CreateTicket inserts a new support ticket.
func (r *Repository) CreateTicket(ctx context.Context, t *SupportTicket) error {
	row := r.pool.QueryRow(ctx, `
		INSERT INTO support_tickets (project_id, subject, status, created_by)
		VALUES ($1, $2, $3, $4)
		RETURNING id, created_at
	`, t.ProjectID, t.Subject, t.Status, t.CreatedBy)
	if err := row.Scan(&t.ID, &t.CreatedAt); err != nil {
		return fmt.Errorf("insert support ticket: %w", err)
	}
	return nil
}

// GetTicket retrieves a support ticket by its ID.
func (r *Repository) GetTicket(ctx context.Context, id int64) (*SupportTicket, error) {
	t := &SupportTicket{}
	row := r.pool.QueryRow(ctx, `
		SELECT id, project_id, subject, status, created_by, created_at
		FROM support_tickets WHERE id = $1
	`, id)
	if err := row.Scan(&t.ID, &t.ProjectID, &t.Subject, &t.Status, &t.CreatedBy, &t.CreatedAt); err != nil {
		return nil, fmt.Errorf("get support ticket: %w", err)
	}
	return t, nil
}

// ListTicketsByProject retrieves all tickets created under a project.
func (r *Repository) ListTicketsByProject(ctx context.Context, projectID int64) ([]*SupportTicket, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, project_id, subject, status, created_by, created_at
		FROM support_tickets WHERE project_id = $1 ORDER BY created_at DESC
	`, projectID)
	if err != nil {
		return nil, fmt.Errorf("query support tickets: %w", err)
	}
	defer rows.Close()
	out := []*SupportTicket{}
	for rows.Next() {
		t := &SupportTicket{}
		if err := rows.Scan(&t.ID, &t.ProjectID, &t.Subject, &t.Status, &t.CreatedBy, &t.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan support ticket: %w", err)
		}
		out = append(out, t)
	}
	return out, nil
}

// UpdateTicketStatus updates the status of a ticket.
func (r *Repository) UpdateTicketStatus(ctx context.Context, id int64, status string) error {
	if _, err := r.pool.Exec(ctx, `UPDATE support_tickets SET status = $1 WHERE id = $2`, status, id); err != nil {
		return fmt.Errorf("update support ticket status: %w", err)
	}
	return nil
}

// CreateMessage inserts a new ticket reply.
func (r *Repository) CreateMessage(ctx context.Context, m *TicketMessage) error {
	row := r.pool.QueryRow(ctx, `
		INSERT INTO ticket_messages (ticket_id, sender_id, message)
		VALUES ($1, $2, $3)
		RETURNING id, created_at
	`, m.TicketID, m.SenderID, m.Message)
	if err := row.Scan(&m.ID, &m.CreatedAt); err != nil {
		return fmt.Errorf("insert ticket message: %w", err)
	}
	return nil
}

// ListMessagesByTicket retrieves all conversational messages for a support ticket.
func (r *Repository) ListMessagesByTicket(ctx context.Context, ticketID int64) ([]*TicketMessage, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, ticket_id, sender_id, message, created_at
		FROM ticket_messages WHERE ticket_id = $1 ORDER BY created_at ASC
	`, ticketID)
	if err != nil {
		return nil, fmt.Errorf("query ticket messages: %w", err)
	}
	defer rows.Close()
	out := []*TicketMessage{}
	for rows.Next() {
		m := &TicketMessage{}
		if err := rows.Scan(&m.ID, &m.TicketID, &m.SenderID, &m.Message, &m.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan ticket message: %w", err)
		}
		out = append(out, m)
	}
	return out, nil
}
