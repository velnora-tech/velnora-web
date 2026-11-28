package controller

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/mail"
	"net/url"
	"strings"
	"time"

	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

type OAuthSyncCtrl struct {
	projectURL string
	apiKey     string
	sync       func(context.Context, string, string) (string, error)
}

func NewOAuthSyncCtrl(projectURL, key string, sync func(context.Context, string, string) (string, error)) *OAuthSyncCtrl {
	return &OAuthSyncCtrl{projectURL: projectURL, apiKey: key, sync: sync}
}

func (c *OAuthSyncCtrl) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	session, ok := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
	if !ok || session == "" {
		respond.Unauthorized(w, "Sign in with your provider again.")
		return
	}
	project, err := url.Parse(c.projectURL)
	if err != nil || project.Scheme != "https" || project.Hostname() == "" || project.User != nil || c.apiKey == "" {
		respond.Error(w, http.StatusServiceUnavailable, "Provider sign-in is temporarily unavailable.")
		return
	}

	userURL := project.ResolveReference(&url.URL{Path: "/auth/v1/user"})
	req, err := http.NewRequestWithContext(r.Context(), http.MethodGet, userURL.String(), nil)
	if err != nil {
		respond.Internal(w, "Prepare provider identity request", err)
		return
	}
	req.Header.Set("Authorization", "Bearer "+session)
	req.Header.Set("apikey", c.apiKey)
	client := &http.Client{Timeout: 5 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error {
		return http.ErrUseLastResponse
	}}
	response, err := client.Do(req)
	if err != nil {
		respond.Error(w, http.StatusServiceUnavailable, "Provider sign-in is temporarily unavailable.")
		return
	}
	defer response.Body.Close()
	switch response.StatusCode {
	case http.StatusUnauthorized, http.StatusForbidden:
		respond.Unauthorized(w, "Sign in with your provider again.")
		return
	case http.StatusOK:
	default:
		respond.Error(w, http.StatusServiceUnavailable, "Provider sign-in is temporarily unavailable.")
		return
	}
	var identity struct {
		Email       string     `json:"email"`
		ConfirmedAt *time.Time `json:"email_confirmed_at"`
		Anonymous   bool       `json:"is_anonymous"`
		Metadata    struct {
			FullName string `json:"full_name"`
		} `json:"user_metadata"`
	}
	if err := json.NewDecoder(response.Body).Decode(&identity); err != nil {
		respond.Internal(w, "Decode provider identity", err)
		return
	}
	address, err := mail.ParseAddress(identity.Email)
	if err != nil || address.Address != identity.Email || identity.ConfirmedAt == nil || identity.Anonymous {
		respond.Unauthorized(w, "A verified provider email is required.")
		return
	}
	token, err := c.sync(r.Context(), identity.Email, strings.TrimSpace(identity.Metadata.FullName))
	if errors.Is(err, domain.ErrProviderAccount) {
		respond.Error(w, http.StatusForbidden, "Sign in with your VELNORA account credentials.")
		return
	}
	if err != nil {
		respond.Internal(w, "Sync provider account", err)
		return
	}
	respond.OK(w, map[string]string{"token": token})
}
