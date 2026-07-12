package controller

import (
	"encoding/json"
	"net/http"
	"strconv"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

type FinanceCtrl struct {
	svc domain.FinanceService
}

func NewFinanceCtrl(svc domain.FinanceService) *FinanceCtrl {
	return &FinanceCtrl{svc: svc}
}

func (c *FinanceCtrl) CreateInvoice(w http.ResponseWriter, r *http.Request) {
	var req struct {
		ProjectID int64     `json:"project_id"`
		Amount    float64   `json:"amount"`
		DueDate   time.Time `json:"due_date"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid request body")
		return
	}
	inv, err := c.svc.CreateInvoice(r.Context(), req.ProjectID, req.Amount, req.DueDate)
	if err != nil {
		respond.Internal(w, "FinanceCtrl.CreateInvoice", err)
		return
	}
	respond.Created(w, inv)
}

func (c *FinanceCtrl) GetInvoice(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid invoice id")
		return
	}
	inv, err := c.svc.GetInvoice(r.Context(), id)
	if err != nil {
		respond.NotFound(w, "invoice not found")
		return
	}
	respond.OK(w, inv)
}

func (c *FinanceCtrl) ListInvoices(w http.ResponseWriter, r *http.Request) {
	projectIDStr := r.URL.Query().Get("project_id")
	if projectIDStr == "" {
		respond.BadRequest(w, "project_id query param is required")
		return
	}
	projectID, err := strconv.ParseInt(projectIDStr, 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid project id")
		return
	}
	invoices, err := c.svc.ListInvoicesByProject(r.Context(), projectID)
	if err != nil {
		respond.Internal(w, "FinanceCtrl.ListInvoices", err)
		return
	}
	respond.OK(w, invoices)
}

func (c *FinanceCtrl) UpdateInvoiceStatus(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid invoice id")
		return
	}
	var req struct {
		Status string `json:"status"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid body")
		return
	}
	if err := c.svc.UpdateInvoiceStatus(r.Context(), id, req.Status); err != nil {
		respond.Internal(w, "FinanceCtrl.UpdateInvoiceStatus", err)
		return
	}
	respond.OK(w, map[string]string{"status": "updated"})
}

func (c *FinanceCtrl) RecordPayment(w http.ResponseWriter, r *http.Request) {
	var req struct {
		InvoiceID     int64   `json:"invoice_id"`
		Amount        float64 `json:"amount"`
		PaymentMethod string  `json:"payment_method"`
		TransactionID string  `json:"transaction_id"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid request body")
		return
	}
	p, err := c.svc.RecordPayment(r.Context(), req.InvoiceID, req.Amount, req.PaymentMethod, req.TransactionID)
	if err != nil {
		respond.Internal(w, "FinanceCtrl.RecordPayment", err)
		return
	}
	respond.Created(w, p)
}

func (c *FinanceCtrl) ListPayments(w http.ResponseWriter, r *http.Request) {
	invoiceIDStr := r.URL.Query().Get("invoice_id")
	if invoiceIDStr == "" {
		respond.BadRequest(w, "invoice_id query param is required")
		return
	}
	invoiceID, err := strconv.ParseInt(invoiceIDStr, 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid invoice id")
		return
	}
	payments, err := c.svc.ListPaymentsByInvoice(r.Context(), invoiceID)
	if err != nil {
		respond.Internal(w, "FinanceCtrl.ListPayments", err)
		return
	}
	respond.OK(w, payments)
}
