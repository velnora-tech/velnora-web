package controller

import (
	"bytes"
	"context"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/golang-jwt/jwt/v4"
	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/middleware"
)

type briefProjectService struct {
	domain.ProjectService
	owner int64
}

func (s briefProjectService) GetProject(_ context.Context, id int64) (*domain.Project, error) {
	return &domain.Project{ID: id, ClientID: &s.owner}, nil
}

type briefCreationService struct {
	domain.CreativeRequestService
	input *domain.UploadCreativeRequestInput
}

func (s *briefCreationService) CreateRequest(_ context.Context, input *domain.UploadCreativeRequestInput) (*domain.CreativeRequest, error) {
	s.input = input
	return &domain.CreativeRequest{ID: 1}, nil
}

func TestCreateBriefRequiresClientProjectOwnership(t *testing.T) {
	const secret = "test-signing-key"
	session, err := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{"sub": "2", "role": "client"}).SignedString([]byte(secret))
	if err != nil {
		t.Fatal(err)
	}

	for _, test := range []struct {
		name   string
		owner  int64
		status int
	}{
		{"owned project", 2, http.StatusCreated},
		{"different client project", 3, http.StatusNotFound},
	} {
		t.Run(test.name, func(t *testing.T) {
			var body bytes.Buffer
			form := multipart.NewWriter(&body)
			for name, value := range map[string]string{
				"title": "New brief", "service_type": "Design", "priority": "medium", "project_id": "10",
			} {
				if err := form.WriteField(name, value); err != nil {
					t.Fatal(err)
				}
			}
			if err := form.Close(); err != nil {
				t.Fatal(err)
			}

			request := httptest.NewRequest(http.MethodPost, "/creative-requests", &body)
			request.Header.Set("Content-Type", form.FormDataContentType())
			request.Header.Set("Authorization", "Bearer "+session)
			response := httptest.NewRecorder()
			service := &briefCreationService{}
			controller := NewCreativeRequestCtrl(service, briefProjectService{owner: test.owner})
			middleware.AuthMiddleware(secret, func(context.Context, int64) (string, error) {
				return "client", nil
			})(http.HandlerFunc(controller.CreateRequest)).ServeHTTP(response, request)

			if response.Code != test.status {
				t.Fatalf("status = %d, want %d: %s", response.Code, test.status, response.Body.String())
			}
			if test.status == http.StatusCreated {
				if service.input == nil || service.input.ClientID != 2 || service.input.ProjectID == nil || *service.input.ProjectID != 10 {
					t.Fatal("brief was not created for the signed-in client and their project")
				}
			} else if service.input != nil {
				t.Fatal("a brief was created against another client's project")
			}
		})
	}
}
