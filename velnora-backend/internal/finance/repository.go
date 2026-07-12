package finance

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
)

// Repository provides DB access for invoices and payments.
type Repository struct {
	pool *pgxpool.Pool
}

// NewRepository creates a new finance repository.
func NewRepository(pool *pgxpool.Pool) *Repository {
	return &Repository{pool: pool}
}

// CreateInvoice inserts a new invoice.
func (r *Repository) CreateInvoice(ctx context.Context, inv *Invoice) error {
	row := r.pool.QueryRow(ctx, `
		INSERT INTO invoices (project_id, amount, status, due_date)
		VALUES ($1, $2, $3, $4)
		RETURNING id, created_at
	`, inv.ProjectID, inv.Amount, inv.Status, inv.DueDate)
	if err := row.Scan(&inv.ID, &inv.CreatedAt); err != nil {
		return fmt.Errorf("insert invoice: %w", err)
	}
	return nil
}

// GetInvoice retrieves an invoice by its ID.
func (r *Repository) GetInvoice(ctx context.Context, id int64) (*Invoice, error) {
	inv := &Invoice{}
	row := r.pool.QueryRow(ctx, `
		SELECT id, project_id, amount, status, due_date, created_at
		FROM invoices WHERE id = $1
	`, id)
	if err := row.Scan(&inv.ID, &inv.ProjectID, &inv.Amount, &inv.Status, &inv.DueDate, &inv.CreatedAt); err != nil {
		return nil, fmt.Errorf("get invoice: %w", err)
	}
	return inv, nil
}

// ListInvoicesByProject retrieves all invoices for a specific project.
func (r *Repository) ListInvoicesByProject(ctx context.Context, projectID int64) ([]*Invoice, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, project_id, amount, status, due_date, created_at
		FROM invoices WHERE project_id = $1 ORDER BY created_at DESC
	`, projectID)
	if err != nil {
		return nil, fmt.Errorf("query invoices: %w", err)
	}
	defer rows.Close()
	var out []*Invoice
	for rows.Next() {
		inv := &Invoice{}
		if err := rows.Scan(&inv.ID, &inv.ProjectID, &inv.Amount, &inv.Status, &inv.DueDate, &inv.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan invoice: %w", err)
		}
		out = append(out, inv)
	}
	return out, nil
}

// UpdateInvoiceStatus updates the status of an invoice.
func (r *Repository) UpdateInvoiceStatus(ctx context.Context, id int64, status string) error {
	if _, err := r.pool.Exec(ctx, `UPDATE invoices SET status = $1 WHERE id = $2`, status, id); err != nil {
		return fmt.Errorf("update invoice status: %w", err)
	}
	return nil
}

// CreatePayment inserts a new payment record.
func (r *Repository) CreatePayment(ctx context.Context, p *Payment) error {
	row := r.pool.QueryRow(ctx, `
		INSERT INTO payments (invoice_id, amount, payment_method, transaction_id)
		VALUES ($1, $2, $3, $4)
		RETURNING id, paid_at
	`, p.InvoiceID, p.Amount, p.PaymentMethod, p.TransactionID)
	if err := row.Scan(&p.ID, &p.PaidAt); err != nil {
		return fmt.Errorf("insert payment: %w", err)
	}
	return nil
}

// ListPaymentsByInvoice retrieves all payment transactions for an invoice.
func (r *Repository) ListPaymentsByInvoice(ctx context.Context, invoiceID int64) ([]*Payment, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, invoice_id, amount, payment_method, transaction_id, paid_at
		FROM payments WHERE invoice_id = $1 ORDER BY paid_at DESC
	`, invoiceID)
	if err != nil {
		return nil, fmt.Errorf("query payments: %w", err)
	}
	defer rows.Close()
	var out []*Payment
	for rows.Next() {
		p := &Payment{}
		if err := rows.Scan(&p.ID, &p.InvoiceID, &p.Amount, &p.PaymentMethod, &p.TransactionID, &p.PaidAt); err != nil {
			return nil, fmt.Errorf("scan payment: %w", err)
		}
		out = append(out, p)
	}
	return out, nil
}
