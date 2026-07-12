package project

import (
	"context"
	"fmt"
	"log"
	"time"
)

// Service contains project business logic.
type Service struct{
    repo *Repository
}

// NewService creates a new project service.
func NewService(repo *Repository) *Service {
    return &Service{repo: repo}
}

// CreateProject creates a new project and auto-assigns onboarding tasks.
func (s *Service) CreateProject(ctx context.Context, clientID int64, name string) (*Project, error) {
    var cid *int64
    if clientID != 0 {
        cid = &clientID
    }
    p := &Project{ClientID: cid, Name: name, Phase: "onboarding", Status: "active"}
    if err := s.repo.CreateProject(ctx, p); err != nil {
        return nil, fmt.Errorf("create project: %w", err)
    }

    // Auto-create onboarding tasks
    onboardingTasks := []string{
        "Discovery call",
        "Client brief/questionnaire",
        "Business, audience, and competitor audit",
    }
    for _, title := range onboardingTasks {
        if _, err := s.AddTask(ctx, p.ID, title); err != nil {
            // Log warning but don't abort project creation
            log.Printf("CreateProject: warning: failed to auto-create task %q: %v", title, err)
        }
    }

    return p, nil
}

// GetProject returns a project by id.
func (s *Service) GetProject(ctx context.Context, id int64) (*Project, error) {
    return s.repo.GetProject(ctx, id)
}

// ListProjects returns all projects.
func (s *Service) ListProjects(ctx context.Context) ([]*Project, error) {
    return s.repo.ListProjects(ctx)
}

// AddTask adds a task to a project.
func (s *Service) AddTask(ctx context.Context, projectID int64, title string) (*Task, error) {
    t := &Task{ProjectID: projectID, Title: title, Status: "todo"}
    if err := s.repo.AddTask(ctx, t); err != nil {
        return nil, fmt.Errorf("add task: %w", err)
    }
    return t, nil
}

// UpdateTaskStatus updates a task's status.
func (s *Service) UpdateTaskStatus(ctx context.Context, taskID int64, status string) error {
    return s.repo.UpdateTaskStatus(ctx, taskID, status)
}

// CreateClientBrief creates or submits onboarding responses for a project.
func (s *Service) CreateClientBrief(ctx context.Context, projectID int64, discoveryNotes, competitorAnalysis, audienceProfile, positioningStatement string) (*ClientBrief, error) {
    cb := &ClientBrief{
        ProjectID:            projectID,
        DiscoveryNotes:       discoveryNotes,
        CompetitorAnalysis:   competitorAnalysis,
        AudienceProfile:      audienceProfile,
        PositioningStatement: positioningStatement,
    }
    if err := s.repo.CreateClientBrief(ctx, cb); err != nil {
        return nil, fmt.Errorf("create client brief: %w", err)
    }
    return cb, nil
}

// GetClientBrief retrieves onboarding responses for a project.
func (s *Service) GetClientBrief(ctx context.Context, projectID int64) (*ClientBrief, error) {
    return s.repo.GetClientBrief(ctx, projectID)
}

// AddProjectKPI adds a campaign metrics tracker.
func (s *Service) AddProjectKPI(ctx context.Context, projectID int64, name string, targetValue float64, unit string) (*ProjectKPI, error) {
    k := &ProjectKPI{
        ProjectID:   projectID,
        Name:        name,
        TargetValue: targetValue,
        Unit:        unit,
    }
    if err := s.repo.AddProjectKPI(ctx, k); err != nil {
        return nil, fmt.Errorf("add project kpi: %w", err)
    }
    return k, nil
}

// UpdateProjectKPIValue updates the progress of a project KPI.
func (s *Service) UpdateProjectKPIValue(ctx context.Context, kpiID int64, currentValue float64) error {
    return s.repo.UpdateProjectKPIValue(ctx, kpiID, currentValue)
}

// GetProjectKPIs retrieves all tracked metrics for a project.
func (s *Service) GetProjectKPIs(ctx context.Context, projectID int64) ([]*ProjectKPI, error) {
    return s.repo.GetProjectKPIs(ctx, projectID)
}

// AddMeetingNote logs a new meeting with summary and action items.
func (s *Service) AddMeetingNote(ctx context.Context, projectID int64, title, summary string, actionItems []string, scheduledAt time.Time) (*MeetingNote, error) {
    mn := &MeetingNote{
        ProjectID:   projectID,
        Title:       title,
        Summary:     summary,
        ActionItems: actionItems,
        ScheduledAt: scheduledAt,
    }
    if err := s.repo.AddMeetingNote(ctx, mn); err != nil {
        return nil, fmt.Errorf("add meeting note: %w", err)
    }
    return mn, nil
}

// GetMeetingNotes lists meetings for a project.
func (s *Service) GetMeetingNotes(ctx context.Context, projectID int64) ([]*MeetingNote, error) {
    return s.repo.GetMeetingNotes(ctx, projectID)
}


