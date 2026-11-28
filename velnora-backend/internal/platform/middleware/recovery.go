package middleware

import (
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"runtime"

	chiMiddleware "github.com/go-chi/chi/v5/middleware"
)

// Recovery middleware handles panics by logging them with detailed traces and returning an HTTP 500 response.
func Recovery(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if err := recover(); err != nil {
				// Capture stack trace
				stack := make([]byte, 2048)
				length := runtime.Stack(stack, false)
				stackTrace := string(stack[:length])

				reqID := chiMiddleware.GetReqID(r.Context())

				// Log panic details using structured logging
				slog.ErrorContext(r.Context(), "panic recovered",
					slog.Any("panic", err),
					slog.String("request_id", reqID),
					slog.String("path", r.URL.Path),
					slog.String("stack_trace", stackTrace),
				)

				// Respond with a clean 500 JSON payload
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(http.StatusInternalServerError)
				_ = json.NewEncoder(w).Encode(map[string]string{
					"error":      "Internal Server Error",
					"message":    fmt.Sprintf("%v", err),
					"request_id": reqID,
				})
			}
		}()
		next.ServeHTTP(w, r)
	})
}
