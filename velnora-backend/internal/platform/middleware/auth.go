package middleware

import (
    "context"
    "log"
    "net/http"
    "strconv"

    jwt "github.com/golang-jwt/jwt/v4"
)

type contextKey string

const (
    ctxUserID contextKey = "user_id"
    ctxRole   contextKey = "role"
)

// AuthMiddleware returns a middleware that validates JWT tokens and injects user info into context.
func AuthMiddleware(secret string) func(http.Handler) http.Handler {
    return func(next http.Handler) http.Handler {
        return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
            auth := r.Header.Get("Authorization")
            if auth == "" {
                log.Println("AuthMiddleware: missing Authorization header")
                http.Error(w, "missing authorization", http.StatusUnauthorized)
                return
            }
            // expect: Bearer <token>
            var tokenStr string
            if len(auth) > 7 && auth[:7] == "Bearer " {
                tokenStr = auth[7:]
            } else {
                log.Println("AuthMiddleware: invalid authorization header format")
                http.Error(w, "invalid authorization format", http.StatusUnauthorized)
                return
            }
            token, err := jwt.Parse(tokenStr, func(t *jwt.Token) (interface{}, error) {
                return []byte(secret), nil
            })
            if err != nil || !token.Valid {
                log.Printf("AuthMiddleware: invalid token: %v", err)
                http.Error(w, "invalid token", http.StatusUnauthorized)
                return
            }
            claims, ok := token.Claims.(jwt.MapClaims)
            if !ok {
                log.Println("AuthMiddleware: invalid token claims conversion")
                http.Error(w, "invalid token claims", http.StatusUnauthorized)
                return
            }
            sub, _ := claims["sub"].(string)
            role, _ := claims["role"].(string)
            // attempt to parse sub to int64; if fails, keep as string
            if id, err := strconv.ParseInt(sub, 10, 64); err == nil {
                ctx := context.WithValue(r.Context(), ctxUserID, id)
                ctx = context.WithValue(ctx, ctxRole, role)
                next.ServeHTTP(w, r.WithContext(ctx))
                return
            }
            ctx := context.WithValue(r.Context(), ctxUserID, sub)
            ctx = context.WithValue(ctx, ctxRole, role)
            next.ServeHTTP(w, r.WithContext(ctx))
        })
    }
}

// UserIDFromContext returns the user ID stored in context.
func UserIDFromContext(ctx context.Context) (interface{}, bool) {
    v := ctx.Value(ctxUserID)
    return v, v != nil
}

// RoleFromContext returns the role stored in context.
func RoleFromContext(ctx context.Context) (string, bool) {
    v, ok := ctx.Value(ctxRole).(string)
    return v, ok
}

// RequireRole restricts access to specific user roles.
func RequireRole(allowedRoles ...string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			role, ok := RoleFromContext(r.Context())
			if !ok {
				http.Error(w, "unauthorized", http.StatusUnauthorized)
				return
			}
			for _, rRole := range allowedRoles {
				if rRole == role {
					next.ServeHTTP(w, r)
					return
				}
			}
			http.Error(w, "forbidden: insufficient permissions", http.StatusForbidden)
		})
	}
}
