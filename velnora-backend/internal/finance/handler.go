package finance

import (
	"encoding/json"
	"log"
	"net/http"
	"strconv"
	"time"

	"github.com/go-chi/chi/v5"
)

// RegisterRoutes registers finance/billing routes.
func RegisterRoutes(r chi.Router, svc *Service) {
	r.Post("/projects/{id}/invoices", createInvoiceHandler(svc))
	r.Get("/projects/{id}/invoices", listInvoicesHandler(svc))
	r.Post("/invoices/{id}/payments", recordPaymentHandler(svc))
}

// @Summary      Create invoice
// @Description  Create a new invoice for a project
// @Tags         Finance
// @Accept       json
// @Produce      json
// @Param        id path integer true "Project ID"
// @Param        request body object true "Invoice details"
// @Success      201 {object} Invoice
// @Failure      400 {string} string "Bad request"
// @Failure      500 {string} string "Server error"
// @Security     Bearer
// @Router       /projects/{id}/invoices [post]
func createInvoiceHandler(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		idStr := chi.URLParam(r, "id")
		projectID, err := strconv.ParseInt(idStr, 10, 64)
		if err != nil {
			log.Printf("createInvoiceHandler: invalid project ID: %v", err)
			http.Error(w, "bad id", http.StatusBadRequest)
			return
		}
		var req struct {
			Amount  float64   `json:"amount"`
			DueDate time.Time `json:"due_date"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			log.Printf("createInvoiceHandler: JSON decode failed: %v", err)
			http.Error(w, "bad request", http.StatusBadRequest)
			return
		}
		inv, err := svc.CreateInvoice(r.Context(), projectID, req.Amount, req.DueDate)
		if err != nil {
			log.Printf("createInvoiceHandler: service call failed: %v", err)
			http.Error(w, "server error", http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusCreated)
		_ = json.NewEncoder(w).Encode(inv)
	}
}

// @Summary      List project invoices
// @Description  Retrieve all invoices logged for a project
// @Tags         Finance
// @Produce      json
// @Param        id path integer true "Project ID"
// @Success      200 {array} Invoice
// @Failure      400 {string} string "Bad request"
// @Failure      500 {string} string "Server error"
// @Security     Bearer
// @Router       /projects/{id}/invoices [get]
func listInvoicesHandler(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		idStr := chi.URLParam(r, "id")
		projectID, err := strconv.ParseInt(idStr, 10, 64)
		if err != nil {
			log.Printf("listInvoicesHandler: invalid project ID: %v", err)
			http.Error(w, "bad id", http.StatusBadRequest)
			return
		}
		invs, err := svc.ListInvoices(r.Context(), projectID)
		if err != nil {
			log.Printf("listInvoicesHandler: service call failed: %v", err)
			http.Error(w, "server error", http.StatusInternalServerError)
			return
		}
		_ = json.NewEncoder(w).Encode(invs)
	}
}

// @Summary      Record payment
// @Description  Record a new payment transaction against an invoice
// @Tags         Finance
// @Accept       json
// @Produce      json
// @Param        id path integer true "Invoice ID"
// @Param        request body object true "Payment details"
// @Success      201 {object} Payment
// @Failure      400 {string} string "Bad request"
// @Failure      500 {string} string "Server error"
// @Security     Bearer
// @Router       /invoices/{id}/payments [post]
func recordPaymentHandler(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		idStr := chi.URLParam(r, "id")
		invoiceID, err := strconv.ParseInt(idStr, 10, 64)
		if err != nil {
			log.Printf("recordPaymentHandler: invalid invoice ID: %v", err)
			http.Error(w, "bad id", http.StatusBadRequest)
			return
		}
		var req struct {
			Amount        float64 `json:"amount"`
			PaymentMethod string  `json:"payment_method"`
			TransactionID string  `json:"transaction_id"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			log.Printf("recordPaymentHandler: JSON decode failed: %v", err)
			http.Error(w, "bad request", http.StatusBadRequest)
			return
		}
		p, err := svc.RecordPayment(r.Context(), invoiceID, req.Amount, req.PaymentMethod, req.TransactionID)
		if err != nil {
			log.Printf("recordPaymentHandler: service call failed: %v", err)
			http.Error(w, "server error", http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusCreated)
		_ = json.NewEncoder(w).Encode(p)
	}
}
