package hr

import (
    "encoding/json"
    "fmt"
    "net/http"

    "github.com/go-chi/chi/v5"
    "github.com/velnora/velnora-backend/internal/platform/middleware"
)

func RegisterRoutes(r chi.Router, svc *Service) {
    r.Route("/hr", func(r chi.Router) {
        r.Post("/attendance/checkin", checkInHandler(svc))
        r.Post("/attendance/checkout", checkOutHandler(svc))
        r.Get("/attendance", getAttendanceHandler(svc))

        r.Post("/leaves", requestLeaveHandler(svc))
        r.Get("/leaves", getLeavesHandler(svc))
        
        r.Get("/admin/leaves", getAllLeavesHandler(svc))
        r.Patch("/admin/leaves/{id}/status", updateLeaveStatusHandler(svc))
    })
}

func checkInHandler(svc *Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        val, ok := middleware.UserIDFromContext(r.Context())
        if !ok {
            http.Error(w, "Unauthorized", http.StatusUnauthorized)
            return
        }
        userID, ok := val.(int64)
        if !ok {
            http.Error(w, "Invalid user ID type", http.StatusInternalServerError)
            return
        }
        if err := svc.CheckIn(r.Context(), userID); err != nil {
            http.Error(w, err.Error(), http.StatusInternalServerError)
            return
        }
        w.WriteHeader(http.StatusOK)
        w.Write([]byte(`{"message":"Checked in successfully"}`))
    }
}

func checkOutHandler(svc *Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        val, ok := middleware.UserIDFromContext(r.Context())
        if !ok {
            http.Error(w, "Unauthorized", http.StatusUnauthorized)
            return
        }
        userID, ok := val.(int64)
        if !ok {
            http.Error(w, "Invalid user ID type", http.StatusInternalServerError)
            return
        }
        if err := svc.CheckOut(r.Context(), userID); err != nil {
            http.Error(w, err.Error(), http.StatusInternalServerError)
            return
        }
        w.WriteHeader(http.StatusOK)
        w.Write([]byte(`{"message":"Checked out successfully"}`))
    }
}

func getAttendanceHandler(svc *Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        val, ok := middleware.UserIDFromContext(r.Context())
        if !ok {
            http.Error(w, "Unauthorized", http.StatusUnauthorized)
            return
        }
        userID, ok := val.(int64)
        if !ok {
            http.Error(w, "Invalid user ID type", http.StatusInternalServerError)
            return
        }
        logs, err := svc.GetAttendance(r.Context(), userID)
        if err != nil {
            http.Error(w, err.Error(), http.StatusInternalServerError)
            return
        }
        w.Header().Set("Content-Type", "application/json")
        _ = json.NewEncoder(w).Encode(logs)
    }
}

func requestLeaveHandler(svc *Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        val, ok := middleware.UserIDFromContext(r.Context())
        if !ok {
            http.Error(w, "Unauthorized", http.StatusUnauthorized)
            return
        }
        userID, ok := val.(int64)
        if !ok {
            http.Error(w, "Invalid user ID type", http.StatusInternalServerError)
            return
        }
        
        var req LeaveRequest
        if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
            http.Error(w, "Invalid request body", http.StatusBadRequest)
            return
        }
        req.UserID = userID
        
        if err := svc.RequestLeave(r.Context(), &req); err != nil {
            http.Error(w, err.Error(), http.StatusInternalServerError)
            return
        }
        
        w.WriteHeader(http.StatusCreated)
        _ = json.NewEncoder(w).Encode(req)
    }
}

func getLeavesHandler(svc *Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        val, ok := middleware.UserIDFromContext(r.Context())
        if !ok {
            http.Error(w, "Unauthorized", http.StatusUnauthorized)
            return
        }
        userID, ok := val.(int64)
        if !ok {
            http.Error(w, "Invalid user ID type", http.StatusInternalServerError)
            return
        }
        leaves, err := svc.GetLeaves(r.Context(), userID)
        if err != nil {
            http.Error(w, err.Error(), http.StatusInternalServerError)
            return
        }
        w.Header().Set("Content-Type", "application/json")
        _ = json.NewEncoder(w).Encode(leaves)
    }
}

func getAllLeavesHandler(svc *Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        // Assume admin check is done via role middleware in real app
        leaves, err := svc.GetAllLeaves(r.Context())
        if err != nil {
            http.Error(w, err.Error(), http.StatusInternalServerError)
            return
        }
        w.Header().Set("Content-Type", "application/json")
        _ = json.NewEncoder(w).Encode(leaves)
    }
}

func updateLeaveStatusHandler(svc *Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        idStr := chi.URLParam(r, "id")
        var data struct {
            Status string `json:"status"`
        }
        if err := json.NewDecoder(r.Body).Decode(&data); err != nil {
            http.Error(w, "Invalid body", http.StatusBadRequest)
            return
        }
        // id string to int64
        var id int64
        fmt.Sscanf(idStr, "%d", &id)
        
        if err := svc.UpdateLeaveStatus(r.Context(), id, data.Status); err != nil {
            http.Error(w, err.Error(), http.StatusInternalServerError)
            return
        }
        w.WriteHeader(http.StatusOK)
        w.Write([]byte(`{"message":"Status updated"}`))
    }
}
