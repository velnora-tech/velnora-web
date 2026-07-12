package user

import (
	"encoding/json"
	"log"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
)

// RegisterRoutes registers user-related HTTP routes.
func RegisterRoutes(r chi.Router, svc *Service) {
	r.Post("/auth/signup", signupHandler(svc))
	r.Post("/auth/login", loginHandler(svc))
}

func signupHandler(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req struct{
			Email string `json:"email"`
			Password string `json:"password"`
			Name string `json:"name"`
			Role string `json:"role"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			log.Printf("signupHandler: JSON decode failed: %v", err)
			http.Error(w, "bad request", http.StatusBadRequest)
			return
		}
		if req.Role == "" {
			req.Role = "client"
		}
		u, err := svc.Signup(r.Context(), req.Email, req.Password, req.Name, req.Role)
		if err != nil {
			log.Printf("signupHandler: service signup failed: %v", err)
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}
		w.WriteHeader(http.StatusCreated)
		_ = json.NewEncoder(w).Encode(map[string]interface{}{"id": u.ID, "email": u.Email, "role": u.Role, "name": u.Name})
	}
}

// @Summary      Register a new user
// @Description  Create a new user account with email, password, name, and role
// @Tags         Authentication
// @Accept       json
// @Produce      json
// @Param        request body object true "Signup details (email, password, name, role)"
// @Success      201 {object} object "User created"
// @Failure      400 {string} string "Bad request"
// @Router       /auth/signup [post]
func loginHandler(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req struct{ Email, Password string }
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			log.Printf("loginHandler: JSON decode failed: %v", err)
			http.Error(w, "bad request", http.StatusBadRequest)
			return
		}
		token, err := svc.Login(r.Context(), req.Email, req.Password)
		if err != nil {
			log.Printf("loginHandler: service login failed: %v", err)
			http.Error(w, "unauthorized", http.StatusUnauthorized)
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]string{"token": token})
	}
}

func meHandler(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		// user id and role are expected to be injected into context by auth middleware
		uid := r.Context().Value("user_id")
		if uid == nil {
			log.Println("meHandler: user ID not found in context")
			http.Error(w, "unauthorized", http.StatusUnauthorized)
			return
		}
		var id int64
		switch v := uid.(type) {
		case int64:
			id = v
		case string:
			id, _ = strconv.ParseInt(v, 10, 64)
		}
		u, err := svc.repo.GetUserByID(r.Context(), id)
		if err != nil {
			log.Printf("meHandler: get user by ID failed: %v", err)
			http.Error(w, "not found", http.StatusNotFound)
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]interface{}{"id": u.ID, "email": u.Email, "name": u.Name, "role": u.Role, "created_at": u.CreatedAt})
	}
}

