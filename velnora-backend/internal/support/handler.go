package support

import (
	"encoding/json"
	"log"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/velnora/velnora-backend/internal/platform/middleware"
)

// RegisterRoutes registers support ticketing routes.
func RegisterRoutes(r chi.Router, svc *Service) {
	r.Post("/projects/{id}/tickets", createTicketHandler(svc))
	r.Get("/projects/{id}/tickets", listTicketsHandler(svc))
	r.Post("/tickets/{id}/messages", createMessageHandler(svc))
	r.Get("/tickets/{id}/messages", listMessagesHandler(svc))
}

func getUserID(r *http.Request) (int64, bool) {
	uid, ok := middleware.UserIDFromContext(r.Context())
	if !ok || uid == nil {
		return 0, false
	}
	switch v := uid.(type) {
	case int64:
		return v, true
	case string:
		id, err := strconv.ParseInt(v, 10, 64)
		if err != nil {
			return 0, false
		}
		return id, true
	default:
		return 0, false
	}
}

// @Summary      Create support ticket
// @Description  Open a new support ticket under a project
// @Tags         Support
// @Accept       json
// @Produce      json
// @Param        id path integer true "Project ID"
// @Param        request body object true "Ticket details"
// @Success      201 {object} SupportTicket
// @Failure      400 {string} string "Bad request"
// @Failure      401 {string} string "Unauthorized"
// @Failure      500 {string} string "Server error"
// @Security     Bearer
// @Router       /projects/{id}/tickets [post]
func createTicketHandler(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		idStr := chi.URLParam(r, "id")
		projectID, err := strconv.ParseInt(idStr, 10, 64)
		if err != nil {
			log.Printf("createTicketHandler: invalid project ID: %v", err)
			http.Error(w, "bad id", http.StatusBadRequest)
			return
		}
		userID, ok := getUserID(r)
		if !ok {
			log.Println("createTicketHandler: failed to get user ID from context")
			http.Error(w, "unauthorized", http.StatusUnauthorized)
			return
		}
		var req struct {
			Subject string `json:"subject"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			log.Printf("createTicketHandler: JSON decode failed: %v", err)
			http.Error(w, "bad request", http.StatusBadRequest)
			return
		}
		t, err := svc.CreateTicket(r.Context(), projectID, req.Subject, userID)
		if err != nil {
			log.Printf("createTicketHandler: service call failed: %v", err)
			http.Error(w, "server error", http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusCreated)
		_ = json.NewEncoder(w).Encode(t)
	}
}

// @Summary      List project support tickets
// @Description  Retrieve all support tickets logged under a project
// @Tags         Support
// @Produce      json
// @Param        id path integer true "Project ID"
// @Success      200 {array} SupportTicket
// @Failure      400 {string} string "Bad request"
// @Failure      500 {string} string "Server error"
// @Security     Bearer
// @Router       /projects/{id}/tickets [get]
func listTicketsHandler(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		idStr := chi.URLParam(r, "id")
		projectID, err := strconv.ParseInt(idStr, 10, 64)
		if err != nil {
			log.Printf("listTicketsHandler: invalid project ID: %v", err)
			http.Error(w, "bad id", http.StatusBadRequest)
			return
		}
		tickets, err := svc.ListTickets(r.Context(), projectID)
		if err != nil {
			log.Printf("listTicketsHandler: service call failed: %v", err)
			http.Error(w, "server error", http.StatusInternalServerError)
			return
		}
		_ = json.NewEncoder(w).Encode(tickets)
	}
}

// @Summary      Add ticket reply
// @Description  Post a conversational reply message to a support ticket
// @Tags         Support
// @Accept       json
// @Produce      json
// @Param        id path integer true "Ticket ID"
// @Param        request body object true "Message details"
// @Success      201 {object} TicketMessage
// @Failure      400 {string} string "Bad request"
// @Failure      401 {string} string "Unauthorized"
// @Failure      500 {string} string "Server error"
// @Security     Bearer
// @Router       /tickets/{id}/messages [post]
func createMessageHandler(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		idStr := chi.URLParam(r, "id")
		ticketID, err := strconv.ParseInt(idStr, 10, 64)
		if err != nil {
			log.Printf("createMessageHandler: invalid ticket ID: %v", err)
			http.Error(w, "bad id", http.StatusBadRequest)
			return
		}
		userID, ok := getUserID(r)
		if !ok {
			log.Println("createMessageHandler: failed to get user ID from context")
			http.Error(w, "unauthorized", http.StatusUnauthorized)
			return
		}
		var req struct {
			Message string `json:"message"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			log.Printf("createMessageHandler: JSON decode failed: %v", err)
			http.Error(w, "bad request", http.StatusBadRequest)
			return
		}
		m, err := svc.CreateMessage(r.Context(), ticketID, userID, req.Message)
		if err != nil {
			log.Printf("createMessageHandler: service call failed: %v", err)
			http.Error(w, "server error", http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusCreated)
		_ = json.NewEncoder(w).Encode(m)
	}
}

// @Summary      List ticket replies
// @Description  Retrieve all conversational reply messages for a support ticket
// @Tags         Support
// @Produce      json
// @Param        id path integer true "Ticket ID"
// @Success      200 {array} TicketMessage
// @Failure      400 {string} string "Bad request"
// @Failure      500 {string} string "Server error"
// @Security     Bearer
// @Router       /tickets/{id}/messages [get]
func listMessagesHandler(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		idStr := chi.URLParam(r, "id")
		ticketID, err := strconv.ParseInt(idStr, 10, 64)
		if err != nil {
			log.Printf("listMessagesHandler: invalid ticket ID: %v", err)
			http.Error(w, "bad id", http.StatusBadRequest)
			return
		}
		msgs, err := svc.ListMessages(r.Context(), ticketID)
		if err != nil {
			log.Printf("listMessagesHandler: service call failed: %v", err)
			http.Error(w, "server error", http.StatusInternalServerError)
			return
		}
		_ = json.NewEncoder(w).Encode(msgs)
	}
}
