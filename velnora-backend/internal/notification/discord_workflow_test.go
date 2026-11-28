package notification

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"reflect"
	"testing"
	"time"

	"github.com/velnora/velnora-backend/internal/repository"
)

func TestDiscordWorkflowDelivery(t *testing.T) {
	projectID := int64(7)
	event := repository.WorkflowEvent{
		ID: 1, Entity: "creative_requests", EntityID: 9, ProjectID: &projectID, Action: "update",
		Before: map[string]any{"status": "working", "progress": float64(30), "description": "private brief"},
		After:  map[string]any{"status": "review", "progress": float64(70), "description": "private brief"},
	}
	for _, tc := range []struct {
		name   string
		status int
		delay  time.Duration
	}{
		{"delivered", http.StatusOK, 0},
		{"rate limited", http.StatusTooManyRequests, 1500 * time.Millisecond},
		{"service unavailable", http.StatusServiceUnavailable, 2 * time.Second},
	} {
		t.Run(tc.name, func(t *testing.T) {
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				if r.Method != http.MethodPost || r.URL.Query().Get("wait") != "true" {
					t.Error("expected a confirmed webhook POST")
				}
				var message discordMessage
				if err := json.NewDecoder(r.Body).Decode(&message); err != nil {
					t.Error(err)
				} else if len(message.Embeds) != 1 || message.Embeds[0].Description != "Creative brief #9 · Project #7" {
					t.Errorf("unexpected message: %+v", message)
				} else {
					want := []discordField{{Name: "Status", Value: "In production → In review"}, {Name: "Progress", Value: "30% → 70%"}}
					if !reflect.DeepEqual(message.Embeds[0].Fields, want) {
						t.Errorf("unexpected fields: %+v", message.Embeds[0].Fields)
					}
				}
				if mentions, ok := message.AllowedMentions["parse"]; !ok || mentions == nil || len(mentions) != 0 {
					t.Error("expected all mentions to be disabled")
				}
				w.Header().Set("Retry-After", "1.5")
				w.WriteHeader(tc.status)
			}))
			defer server.Close()
			discord := DiscordWorkflow{webhookURL: server.URL + "?wait=true", client: server.Client()}
			if delay := discord.deliver(context.Background(), event); delay != tc.delay {
				t.Errorf("delay = %v, want %v", delay, tc.delay)
			}
		})
	}
}

func TestDiscordWorkflowRejectsOtherDestinations(t *testing.T) {
	for _, address := range []string{
		"http://discord.com/api/webhooks/123/token",
		"https://discord.com.evil.test/api/webhooks/123/token",
		"https://discord.com/api/webhooks/123/token/github",
	} {
		if _, err := NewDiscordWorkflow(address, "https://velnora.studio"); err == nil {
			t.Errorf("accepted %q", address)
		}
	}
	discord, err := NewDiscordWorkflow("https://discord.com/api/webhooks/123/token", "https://velnora.studio/")
	if err != nil || discord.adminURL != "https://velnora.studio/admin" {
		t.Fatalf("valid Discord webhook rejected: %v", err)
	}
}
