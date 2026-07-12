package service

import (
	"context"
	"fmt"
	"time"

	"github.com/velnora/velnora-backend/internal/domain"
)

type FinanceSvc struct {
	repo domain.FinanceRepository
}

func NewFinanceSvc(repo domain.FinanceRepository) *FinanceSvc {
	return &FinanceSvc{repo: repo}
}

func (s *FinanceSvc) CreateInvoice(ctx context.Context, projectID int64, amount float64, dueDate time.Time) (*domain.Invoice, error) {
	inv := &domain.Invoice{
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

func (s *FinanceSvc) GetInvoice(ctx context.Context, id int64) (*domain.Invoice, error) {
	return s.repo.GetInvoice(ctx, id)
}

func (s *FinanceSvc) ListInvoicesByProject(ctx context.Context, projectID int64) ([]*domain.Invoice, error) {
	return s.repo.ListInvoicesByProject(ctx, projectID)
}

func (s *FinanceSvc) UpdateInvoiceStatus(ctx context.Context, id int64, status string) error {
	return s.repo.UpdateInvoiceStatus(ctx, id, status)
}

func (s *FinanceSvc) RecordPayment(ctx context.Context, invoiceID int64, amount float64, method, txID string) (*domain.Payment, error) {
	p := &domain.Payment{
		InvoiceID:     invoiceID,
		Amount:        amount,
		PaymentMethod: method,
		TransactionID: txID,
	}
	if err := s.repo.CreatePayment(ctx, p); err != nil {
		return nil, fmt.Errorf("record payment: %w", err)
	}
	if err := s.repo.UpdateInvoiceStatus(ctx, invoiceID, "paid"); err != nil {
		return nil, fmt.Errorf("update invoice status to paid: %w", err)
	}
	return p, nil
}

func (s *FinanceSvc) ListPaymentsByInvoice(ctx context.Context, invoiceID int64) ([]*domain.Payment, error) {
	return s.repo.ListPaymentsByInvoice(ctx, invoiceID)
}

var _ domain.FinanceService = (*FinanceSvc)(nil)
