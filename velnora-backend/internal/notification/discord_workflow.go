package notification

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/velnora/velnora-backend/internal/repository"
)

type DiscordWorkflow struct {
	webhookURL string
	adminURL   string
	client     *http.Client
}

var discordWebhookPath = regexp.MustCompile(`^/api/(v[0-9]+/)?webhooks/[0-9]+/[A-Za-z0-9_-]+$`)

func NewDiscordWorkflow(webhook, frontend string) (*DiscordWorkflow, error) {
	endpoint, err := url.Parse(webhook)
	if err != nil || endpoint.Scheme != "https" || endpoint.Host != "discord.com" ||
		endpoint.User != nil || !discordWebhookPath.MatchString(endpoint.EscapedPath()) {
		return nil, errors.New("expected a Discord channel webhook URL")
	}
	endpoint.RawQuery = "wait=true"
	endpoint.Fragment = ""
	return &DiscordWorkflow{
		webhookURL: endpoint.String(),
		adminURL:   strings.TrimRight(frontend, "/") + "/admin",
		client: &http.Client{
			Timeout: 6 * time.Second,
			CheckRedirect: func(*http.Request, []*http.Request) error {
				return http.ErrUseLastResponse
			},
		},
	}, nil
}

func (d *DiscordWorkflow) Run(ctx context.Context, pool *pgxpool.Pool) {
	for ctx.Err() == nil {
		attemptCtx, cancel := context.WithTimeout(ctx, 12*time.Second)
		found, delay, err := repository.DeliverWorkflowEvent(attemptCtx, pool, d.deliver)
		cancel()
		if err != nil && ctx.Err() == nil {
			slog.Error("could not process Discord workflow outbox", "error", err)
		}
		if err == nil && found && delay == 0 {
			continue
		}
		timer := time.NewTimer(max(2*time.Second, delay))
		select {
		case <-timer.C:
		case <-ctx.Done():
			timer.Stop()
		}
	}
}

func (d *DiscordWorkflow) deliver(ctx context.Context, event repository.WorkflowEvent) time.Duration {
	body, err := json.Marshal(d.message(event))
	if err != nil {
		slog.Error("could not encode Discord workflow event", "event_id", event.ID)
		return 5 * time.Minute
	}
	request, err := http.NewRequestWithContext(ctx, http.MethodPost, d.webhookURL, bytes.NewReader(body))
	if err != nil {
		slog.Error("could not build Discord webhook request", "event_id", event.ID)
		return 5 * time.Minute
	}
	request.Header.Set("Content-Type", "application/json")
	response, err := d.client.Do(request)
	if err != nil {
		// Request errors can contain the secret webhook URL.
		slog.Warn("Discord webhook connection failed", "event_id", event.ID)
		return 2 * time.Second
	}
	defer response.Body.Close()
	if response.StatusCode >= 200 && response.StatusCode < 300 {
		return 0
	}
	slog.Warn("Discord workflow webhook returned an error", "event_id", event.ID, "status", response.StatusCode)
	if response.StatusCode == http.StatusTooManyRequests {
		if delay, err := time.ParseDuration(response.Header.Get("Retry-After") + "s"); err == nil && delay > 0 {
			return delay
		}
		return 5 * time.Second
	}
	if response.StatusCode >= 500 {
		return 2 * time.Second
	}
	return 5 * time.Minute
}

type discordField struct {
	Name  string `json:"name"`
	Value string `json:"value"`
}

type discordEmbed struct {
	Title       string         `json:"title"`
	Description string         `json:"description"`
	URL         string         `json:"url"`
	Color       int            `json:"color"`
	Timestamp   time.Time      `json:"timestamp"`
	Fields      []discordField `json:"fields,omitempty"`
}

type discordMessage struct {
	Embeds          []discordEmbed      `json:"embeds"`
	AllowedMentions map[string][]string `json:"allowed_mentions"`
}

func (d *DiscordWorkflow) message(event repository.WorkflowEvent) discordMessage {
	entity := map[string]string{
		"projects": "Project", "tasks": "Task", "creative_requests": "Creative brief", "assets": "Asset review",
	}[event.Entity]
	action := map[string]string{"insert": "created", "update": "updated", "delete": "deleted"}[event.Action]
	description := fmt.Sprintf("%s #%d", entity, event.EntityID)
	if event.ProjectID != nil && event.Entity != "projects" {
		description += fmt.Sprintf(" · Project #%d", *event.ProjectID)
	}
	embed := discordEmbed{
		Title: entity + " " + action, Description: description, URL: d.adminURL,
		Color: 0x13B8B0, Timestamp: event.CreatedAt,
	}
	fields := []struct{ key, label string }{
		{"phase", "Project phase"}, {"verification_phase", "Verification phase"},
		{"status", "Status"}, {"progress", "Progress"},
		{"assigned_to", "Assignee"}, {"assignee_id", "Assignee"},
		{"delivery_date", "Delivery date"}, {"deadline", "Deadline"},
		{"expected_delivery", "Expected delivery"}, {"due_date", "Due date"},
	}
	for _, field := range fields {
		before, had := event.Before[field.key]
		after, has := event.After[field.key]
		if !had && !has {
			continue
		}
		value := workflowValue(field.key, after)
		if had {
			value = workflowValue(field.key, before)
			if has {
				value += " → " + workflowValue(field.key, after)
			}
		}
		embed.Fields = append(embed.Fields, discordField{Name: field.label, Value: value})
	}
	return discordMessage{Embeds: []discordEmbed{embed}, AllowedMentions: map[string][]string{"parse": {}}}
}

func workflowValue(key string, value any) string {
	switch v := value.(type) {
	case float64:
		number := strconv.FormatFloat(v, 'f', -1, 64)
		switch key {
		case "progress":
			return number + "%"
		case "assigned_to", "assignee_id":
			return "User #" + number
		case "verification_phase":
			return number + " · " + map[string]string{
				"1": "Intake & requirements", "2": "Audit & assignment", "3": "Execution & delivery",
			}[number]
		}
		return number
	case string:
		if date, err := time.Parse(time.RFC3339Nano, v); err == nil {
			return date.Format("02 Jan 2006")
		}
		if label, ok := map[string]string{
			"todo": "To do", "in_progress": "In progress", "done": "Done",
			"active": "Active", "onboarding": "Onboarding", "strategy": "Strategy",
			"execution": "Execution", "reporting": "Reporting", "pending": "Pending",
			"assigned": "Assigned", "working": "In production", "designing": "Designing",
			"development": "In development", "review": "In review",
			"needs_revision": "Needs revision", "approved": "Approved",
			"completed": "Completed", "rejected": "Rejected",
		}[v]; ok {
			return label
		}
	}
	return "—"
}
