package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/velnora/velnora-backend/internal/domain"
)

// CRMRepo implements domain.CRMRepository using PostgreSQL.
type CRMRepo struct{ pool *pgxpool.Pool }

func NewCRMRepo(pool *pgxpool.Pool) *CRMRepo { return &CRMRepo{pool: pool} }

func (r *CRMRepo) CreateLead(ctx context.Context, l *domain.Lead) error {
	return r.pool.QueryRow(ctx, `
		INSERT INTO leads (name, email, company, budget, message, status)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING id, created_at
	`, l.Name, l.Email, l.Company, l.Budget, l.Message, l.Status).Scan(&l.ID, &l.CreatedAt)
}

func (r *CRMRepo) ListLeads(ctx context.Context) ([]*domain.Lead, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, name, email, company, COALESCE(budget,''), COALESCE(message,''), status, created_at
		FROM leads ORDER BY created_at DESC
	`)
	if err != nil {
		return nil, fmt.Errorf("list leads: %w", err)
	}
	defer rows.Close()
	var out []*domain.Lead
	for rows.Next() {
		l := &domain.Lead{}
		if err := rows.Scan(&l.ID, &l.Name, &l.Email, &l.Company, &l.Budget, &l.Message, &l.Status, &l.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan lead: %w", err)
		}
		out = append(out, l)
	}
	return out, nil
}

func (r *CRMRepo) GetLeadByID(ctx context.Context, id int64) (*domain.Lead, error) {
	l := &domain.Lead{}
	err := r.pool.QueryRow(ctx, `
		SELECT id, name, email, company, COALESCE(budget,''), COALESCE(message,''), status, created_at
		FROM leads WHERE id = $1
	`, id).Scan(&l.ID, &l.Name, &l.Email, &l.Company, &l.Budget, &l.Message, &l.Status, &l.CreatedAt)
	if err != nil {
		return nil, fmt.Errorf("get lead: %w", err)
	}
	return l, nil
}

func (r *CRMRepo) UpdateLeadStatus(ctx context.Context, id int64, status string) error {
	_, err := r.pool.Exec(ctx, `UPDATE leads SET status = $1 WHERE id = $2`, status, id)
	return err
}

func (r *CRMRepo) CreateClient(ctx context.Context, c *domain.Client) error {
	return r.pool.QueryRow(ctx, `
		INSERT INTO clients (name, contact_email)
		VALUES ($1, $2)
		RETURNING id, created_at
	`, c.Name, c.ContactEmail).Scan(&c.ID, &c.CreatedAt)
}

var _ domain.CRMRepository = (*CRMRepo)(nil)
