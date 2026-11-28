package controller

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/turnstile"
)

type loginServiceStub struct {
	domain.UserService
	calls int
}

func (s *loginServiceStub) Login(context.Context, string, string) (string, error) {
	s.calls++
	return "session", nil
}

func TestPasswordLoginRequiresTurnstile(t *testing.T) {
	for _, tc := range []struct {
		token string
		err   error
		want  int
		calls int
	}{
		{"", turnstile.ErrRejected, http.StatusBadRequest, 0},
		{"rejected", turnstile.ErrRejected, http.StatusBadRequest, 0},
		{"unavailable", turnstile.ErrUnavailable, http.StatusServiceUnavailable, 0},
		{"verified", nil, http.StatusOK, 1},
	} {
		t.Run(tc.token+" verification", func(t *testing.T) {
			svc := &loginServiceStub{}
			ctrl := NewUserCtrl(svc, func(_ context.Context, token, action string) error {
				if token != tc.token || action != "login" {
					t.Fatalf("unexpected token or action")
				}
				return tc.err
			})
			body := strings.NewReader(`{"email":"client@example.com","password":"example","turnstile_token":"` + tc.token + `"}`)
			res := httptest.NewRecorder()
			ctrl.Login(res, httptest.NewRequest(http.MethodPost, "/auth/login", body))
			if res.Code != tc.want || svc.calls != tc.calls {
				t.Fatalf("status = %d, credential checks = %d, want %d and %d", res.Code, svc.calls, tc.want, tc.calls)
			}
		})
	}
}
