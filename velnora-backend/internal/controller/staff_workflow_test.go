package controller

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v4"
	"github.com/velnora/velnora-backend/internal/platform/middleware"
)

func TestSuperAdminRequiresConfiguredDatabaseAdmin(t *testing.T) {
	const secret = "staff-permission-test"
	workflow := StaffWorkflow{SuperAdminID: 42}
	cases := []struct {
		name   string
		id     string
		role   string
		status int
	}{
		{"configured owner", "42", "admin", http.StatusNoContent},
		{"regular admin", "43", "admin", http.StatusForbidden},
		{"employee with owner ID", "42", "employee", http.StatusForbidden},
		{"legacy environment admin", "0", "admin", http.StatusForbidden},
	}
	for _, test := range cases {
		t.Run(test.name, func(t *testing.T) {
			token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
				"sub": test.id, "role": test.role, "exp": time.Now().Add(time.Minute).Unix(),
			})
			signed, err := token.SignedString([]byte(secret))
			if err != nil {
				t.Fatal(err)
			}
			handler := middleware.AuthMiddleware(secret, func(context.Context, int64) (string, error) {
				return test.role, nil
			})(workflow.RequireSuperAdmin(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
				w.WriteHeader(http.StatusNoContent)
			})))
			request := httptest.NewRequest(http.MethodPut, "/admin/staff-structure/members/43", nil)
			request.Header.Set("Authorization", "Bearer "+signed)
			response := httptest.NewRecorder()
			handler.ServeHTTP(response, request)
			if response.Code != test.status {
				t.Fatalf("status = %d, want %d", response.Code, test.status)
			}
		})
	}
}
