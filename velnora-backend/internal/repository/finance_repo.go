package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/velnora/velnora-backend/internal/domain"
)

// FinanceRepo implements domain.FinanceRepository using PostgreSQL.
type FinanceRepo struct{ pool *pgxpool.Pool }

func NewFinanceRepo(pool *pgxpool.Pool) *FinanceRepo { return &FinanceRepo{pool: pool} }

func (r *FinanceRepo) CreateInvoice(ctx context.Context, inv *domain.Invoice) error {
	return r.pool.QueryRow(ctx, `
		INSERT INTO invoices (project_id, amount, status, due_date)
		VALUES ($1, $2, $3, $4)
		RETURNING id, created_at
	`, inv.ProjectID, inv.Amount, inv.Status, inv.DueDate).Scan(&inv.ID, &inv.CreatedAt)
}

func (r *FinanceRepo) GetInvoice(ctx context.Context, id int64) (*domain.Invoice, error) {
	inv := &domain.Invoice{}
	err := r.pool.QueryRow(ctx, `
		SELECT id, project_id, amount, status, due_date, created_at
		FROM invoices WHERE id = $1
	`, id).Scan(&inv.ID, &inv.ProjectID, &inv.Amount, &inv.Status, &inv.DueDate, &inv.CreatedAt)
	if err != nil {
		return nil, fmt.Errorf("get invoice: %w", err)
	}
	return inv, nil
}

func (r *FinanceRepo) ListInvoicesByProject(ctx context.Context, projectID int64) ([]*domain.Invoice, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, project_id, amount, status, due_date, created_at
		FROM invoices WHERE project_id = $1 ORDER BY created_at DESC
	`, projectID)
	if err != nil {
		return nil, fmt.Errorf("list invoices: %w", err)
	}
	defer rows.Close()
	var out []*domain.Invoice
	for rows.Next() {
		inv := &domain.Invoice{}
		if err := rows.Scan(&inv.ID, &inv.ProjectID, &inv.Amount, &inv.Status, &inv.DueDate, &inv.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan invoice: %w", err)
		}
		out = append(out, inv)
	}
	return out, nil
}

func (r *FinanceRepo) UpdateInvoiceStatus(ctx context.Context, id int64, status string) error {
	_, err := r.pool.Exec(ctx, `UPDATE invoices SET status = $1 WHERE id = $2`, status, id)
	return err
}

func (r *FinanceRepo) CreatePayment(ctx context.Context, p *domain.Payment) error {
	return r.pool.QueryRow(ctx, `
		INSERT INTO payments (invoice_id, amount, payment_method, transaction_id)
		VALUES ($1, $2, $3, $4)
		RETURNING id, paid_at
	`, p.InvoiceID, p.Amount, p.PaymentMethod, p.TransactionID).Scan(&p.ID, &p.PaidAt)
}

func (r *FinanceRepo) ListPaymentsByInvoice(ctx context.Context, invoiceID int64) ([]*domain.Payment, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, invoice_id, amount, payment_method, transaction_id, paid_at
		FROM payments WHERE invoice_id = $1 ORDER BY paid_at DESC
	`, invoiceID)
	if err != nil {
		return nil, fmt.Errorf("list payments: %w", err)
	}
	defer rows.Close()
	var out []*domain.Payment
	for rows.Next() {
		p := &domain.Payment{}
		if err := rows.Scan(&p.ID, &p.InvoiceID, &p.Amount, &p.PaymentMethod, &p.TransactionID, &p.PaidAt); err != nil {
			return nil, fmt.Errorf("scan payment: %w", err)
		}
		out = append(out, p)
	}
	return out, nil
}

var _ domain.FinanceRepository = (*FinanceRepo)(nil)
