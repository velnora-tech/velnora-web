package crm

import (
	"encoding/json"
	"log"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
)

// RegisterRoutes registers CRM routes.
func RegisterRoutes(r chi.Router, svc *Service) {
	r.Get("/leads", listLeadsHandler(svc))
	r.Post("/leads", createLeadHandler(svc))
	r.Patch("/leads/{id}/status", updateLeadStatusHandler(svc))
}

// @Summary      List all leads
// @Description  Retrieve all leads ordered by newest first
// @Tags         CRM
// @Produce      json
// @Success      200 {array} object "List of leads"
// @Failure      500 {string} string "Server error"
// @Router       /leads [get]
func listLeadsHandler(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		leads, err := svc.ListLeads(r.Context())
		if err != nil {
			log.Printf("listLeadsHandler: service call failed: %v", err)
			http.Error(w, "server error", http.StatusInternalServerError)
			return
		}
		_ = json.NewEncoder(w).Encode(leads)
	}
}

// @Summary      Create a new lead
// @Description  Create a new lead with name, email, and company
// @Tags         CRM
// @Accept       json
// @Produce      json
// @Param        request body object true "Lead details"
// @Success      201 {object} object "Lead created"
// @Failure      400 {string} string "Bad request"
// @Failure      500 {string} string "Server error"
// @Router       /leads [post]
func createLeadHandler(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req struct{ Name, Email, Company string }
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			log.Printf("createLeadHandler: JSON decode failed: %v", err)
			http.Error(w, "bad request", http.StatusBadRequest)
			return
		}
		l, err := svc.CreateLead(r.Context(), req.Name, req.Email, req.Company)
		if err != nil {
			log.Printf("createLeadHandler: service call failed: %v", err)
			http.Error(w, "server error", http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusCreated)
		_ = json.NewEncoder(w).Encode(l)
	}
}

// @Summary      Update lead status
// @Description  Update a lead's status (new/contacted/proposal/won/lost). Setting to 'won' auto-creates a project.
// @Tags         CRM
// @Accept       json
// @Produce      json
// @Param        id path integer true "Lead ID"
// @Param        request body object true "Status to set"
// @Success      200
// @Failure      400 {string} string "Bad request"
// @Failure      500 {string} string "Server error"
// @Router       /leads/{id}/status [patch]
func updateLeadStatusHandler(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		idStr := chi.URLParam(r, "id")
		id, err := strconv.ParseInt(idStr, 10, 64)
		if err != nil {
			log.Printf("updateLeadStatusHandler: invalid lead ID: %v", err)
			http.Error(w, "bad id", http.StatusBadRequest)
			return
		}
		var req struct{ Status string }
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			log.Printf("updateLeadStatusHandler: JSON decode failed: %v", err)
			http.Error(w, "bad request", http.StatusBadRequest)
			return
		}
		if req.Status == "won" {
			if err := svc.MarkAsWon(r.Context(), id); err != nil {
				log.Printf("updateLeadStatusHandler (won): service call failed: %v", err)
				http.Error(w, "server error", http.StatusInternalServerError)
				return
			}
			w.WriteHeader(http.StatusOK)
			return
		}
		if err := svc.repo.UpdateLeadStatus(r.Context(), id, req.Status); err != nil {
			log.Printf("updateLeadStatusHandler: repository update failed: %v", err)
			http.Error(w, "server error", http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusOK)
	}
}
