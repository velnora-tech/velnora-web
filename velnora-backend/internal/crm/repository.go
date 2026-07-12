package crm

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
)

// Repository provides DB access for CRM domain.
type Repository struct{
	pool *pgxpool.Pool
}

// NewRepository creates a new CRM repository.
func NewRepository(pool *pgxpool.Pool) *Repository {
	return &Repository{pool: pool}
}

// CreateClient inserts a new client.
func (r *Repository) CreateClient(ctx context.Context, c *Client) error {
	row := r.pool.QueryRow(ctx, `
		INSERT INTO clients (name, contact_email)
		VALUES ($1, $2)
		RETURNING id, created_at
	`, c.Name, c.ContactEmail)
	if err := row.Scan(&c.ID, &c.CreatedAt); err != nil {
		return fmt.Errorf("insert client: %w", err)
	}
	return nil
}

// CreateLead inserts a new lead.
func (r *Repository) CreateLead(ctx context.Context, l *Lead) error {
	row := r.pool.QueryRow(ctx, `
		INSERT INTO leads (name, email, company, status)
		VALUES ($1, $2, $3, $4)
		RETURNING id, created_at
	`, l.Name, l.Email, l.Company, l.Status)
	if err := row.Scan(&l.ID, &l.CreatedAt); err != nil {
		return fmt.Errorf("insert lead: %w", err)
	}
	return nil
}

// ListLeads returns all leads.
func (r *Repository) ListLeads(ctx context.Context) ([]*Lead, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, name, email, company, status, created_at FROM leads ORDER BY created_at DESC
	`)
	if err != nil {
		return nil, fmt.Errorf("query leads: %w", err)
	}
	defer rows.Close()
	var out []*Lead
	for rows.Next() {
		l := &Lead{}
		if err := rows.Scan(&l.ID, &l.Name, &l.Email, &l.Company, &l.Status, &l.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan lead: %w", err)
		}
		out = append(out, l)
	}
	return out, nil
}

// GetLeadByID returns a lead by id.
func (r *Repository) GetLeadByID(ctx context.Context, id int64) (*Lead, error) {
	l := &Lead{}
	row := r.pool.QueryRow(ctx, `
		SELECT id, name, email, company, status, created_at FROM leads WHERE id = $1
	`, id)
	if err := row.Scan(&l.ID, &l.Name, &l.Email, &l.Company, &l.Status, &l.CreatedAt); err != nil {
		return nil, fmt.Errorf("get lead: %w", err)
	}
	return l, nil
}

// UpdateLeadStatus updates a lead's status.
func (r *Repository) UpdateLeadStatus(ctx context.Context, id int64, status string) error {
	if _, err := r.pool.Exec(ctx, `UPDATE leads SET status = $1 WHERE id = $2`, status, id); err != nil {
		return fmt.Errorf("update lead status: %w", err)
	}
	return nil
}
