package project

import "time"

// Project represents a client project.
type Project struct {
    ID        int64     `db:"id" json:"id"`
    ClientID  *int64    `db:"client_id" json:"client_id"`
    Name      string    `db:"name" json:"name"`
    Phase     string    `db:"phase" json:"phase"`
    Status    string    `db:"status" json:"status"`
    CreatedAt time.Time `db:"created_at" json:"created_at"`
}

// Task represents a project task.
type Task struct {
    ID         int64      `db:"id" json:"id"`
    ProjectID  int64      `db:"project_id" json:"project_id"`
    Title      string     `db:"title" json:"title"`
    Status     string     `db:"status" json:"status"`
    AssigneeID *int64     `db:"assignee_id" json:"assignee_id"`
    DueDate    *time.Time `db:"due_date" json:"due_date"`
    CreatedAt  time.Time  `db:"created_at" json:"created_at"`
}

// ClientBrief represents a client onboarding brief/questionnaire responses.
type ClientBrief struct {
    ID                   int64     `db:"id" json:"id"`
    ProjectID            int64     `db:"project_id" json:"project_id"`
    DiscoveryNotes       string    `db:"discovery_notes" json:"discovery_notes"`
    CompetitorAnalysis   string    `db:"competitor_analysis" json:"competitor_analysis"`
    AudienceProfile      string    `db:"audience_profile" json:"audience_profile"`
    PositioningStatement string    `db:"positioning_statement" json:"positioning_statement"`
    CreatedAt            time.Time `db:"created_at" json:"created_at"`
}

// ProjectKPI represents a campaign metrics target and current status.
type ProjectKPI struct {
    ID           int64     `db:"id" json:"id"`
    ProjectID    int64     `db:"project_id" json:"project_id"`
    Name         string    `db:"name" json:"name"`
    TargetValue  float64   `db:"target_value" json:"target_value"`
    CurrentValue float64   `db:"current_value" json:"current_value"`
    Unit         string    `db:"unit" json:"unit"`
    UpdatedAt    time.Time `db:"updated_at" json:"updated_at"`
}

// MeetingNote represents a logged meeting note and actions.
type MeetingNote struct {
    ID          int64     `db:"id" json:"id"`
    ProjectID   int64     `db:"project_id" json:"project_id"`
    Title       string    `db:"title" json:"title"`
    Summary     string    `db:"summary" json:"summary"`
    ActionItems []string  `db:"action_items" json:"action_items"`
    ScheduledAt time.Time `db:"scheduled_at" json:"scheduled_at"`
    CreatedAt   time.Time `db:"created_at" json:"created_at"`
}

