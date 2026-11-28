package middleware

import (
	"context"
	"log"
	"net/http"
	"time"
)

const requestPathKey contextKey = "request_path"

func RequestPathFromContext(ctx context.Context) (string, bool) {
	path, ok := ctx.Value(requestPathKey).(string)
	return path, ok
}

// Logging middleware placeholder.
func Logging(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), requestPathKey, r.URL.Path)))
		log.Printf("%s %s %s", r.Method, r.URL.Path, time.Since(start))
	})
}
