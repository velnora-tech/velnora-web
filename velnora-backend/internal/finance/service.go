package finance

import (
	"context"
	"fmt"
	"time"
)

// Service containing billing logic.
type Service struct {
	repo *Repository
}

// NewService creates a new finance service.
func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

// CreateInvoice generates a new invoice for a project.
func (s *Service) CreateInvoice(ctx context.Context, projectID int64, amount float64, dueDate time.Time) (*Invoice, error) {
	inv := &Invoice{
		ProjectID: projectID,
		Amount:    amount,
		Status:    "draft",
		DueDate:   dueDate,
	}
	if err := s.repo.CreateInvoice(ctx, inv); err != nil {
		return nil, fmt.Errorf("create invoice: %w", err)
	}
	return inv, nil
}

// GetInvoice returns an invoice by id.
func (s *Service) GetInvoice(ctx context.Context, id int64) (*Invoice, error) {
	return s.repo.GetInvoice(ctx, id)
}

// ListInvoices lists all invoices for a project.
func (s *Service) ListInvoices(ctx context.Context, projectID int64) ([]*Invoice, error) {
	return s.repo.ListInvoicesByProject(ctx, projectID)
}

// RecordPayment records a payment and updates the invoice status to paid.
func (s *Service) RecordPayment(ctx context.Context, invoiceID int64, amount float64, method, transactionID string) (*Payment, error) {
	p := &Payment{
		InvoiceID:     invoiceID,
		Amount:        amount,
		PaymentMethod: method,
		TransactionID: transactionID,
	}
	if err := s.repo.CreatePayment(ctx, p); err != nil {
		return nil, fmt.Errorf("record payment: %w", err)
	}
	// Update invoice status to 'paid'
	if err := s.repo.UpdateInvoiceStatus(ctx, invoiceID, "paid"); err != nil {
		return nil, fmt.Errorf("update invoice to paid: %w", err)
	}
	return p, nil
}
