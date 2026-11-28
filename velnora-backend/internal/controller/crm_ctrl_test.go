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

type testCRMService struct {
	domain.CRMService
	created bool
}

func (s *testCRMService) CreateLead(_ context.Context, _, _, _, _, _ string) (*domain.Lead, error) {
	s.created = true
	return &domain.Lead{}, nil
}

func TestCreateLeadRequiresVerification(t *testing.T) {
	for _, tc := range []struct {
		name       string
		verifyErr  error
		wantStatus int
	}{
		{name: "verified", wantStatus: http.StatusCreated},
		{name: "rejected", verifyErr: turnstile.ErrRejected, wantStatus: http.StatusBadRequest},
		{name: "unavailable", verifyErr: turnstile.ErrUnavailable, wantStatus: http.StatusServiceUnavailable},
	} {
		t.Run(tc.name, func(t *testing.T) {
			service := &testCRMService{}
			controller := NewCRMCtrl(service, func(_ context.Context, token, action string) error {
				if token != "test-token" || action != "contact" {
					t.Errorf("unexpected verification input %q, %q", token, action)
				}
				return tc.verifyErr
			})
			req := httptest.NewRequest(http.MethodPost, "/crm/leads", strings.NewReader(`{"name":"Example","email":"hello@example.test","turnstile_token":"test-token"}`))
			response := httptest.NewRecorder()
			controller.CreateLead(response, req)

			if response.Code != tc.wantStatus || service.created != (tc.wantStatus == http.StatusCreated) {
				t.Errorf("CreateLead status = %d, created = %t, want status %d", response.Code, service.created, tc.wantStatus)
			}
		})
	}
}
