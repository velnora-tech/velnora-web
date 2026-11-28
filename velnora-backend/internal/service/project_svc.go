package service

import (
	"context"
	"fmt"
	"log"
	"time"

	"github.com/velnora/velnora-backend/internal/domain"
)

type ProjectSvc struct {
	repo domain.ProjectRepository
}

func NewProjectSvc(repo domain.ProjectRepository) *ProjectSvc {
	return &ProjectSvc{repo: repo}
}

// CreateProject creates a new project and auto-assigns onboarding tasks and default KPIs.
func (s *ProjectSvc) CreateProject(ctx context.Context, clientID int64, name, budget, requirements string, deliveryDate *time.Time) (*domain.Project, error) {
	var cid *int64
	if clientID != 0 {
		cid = &clientID
	}
	p := &domain.Project{
		ClientID:          cid,
		Name:              name,
		Phase:             "onboarding",
		Status:            "active",
		Budget:            budget,
		Requirements:      requirements,
		DeliveryDate:      deliveryDate,
		VerificationPhase: 1, // Start in phase 1 (requirements intake)
	}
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
			log.Printf("CreateProject: warning: failed to auto-create task %q: %v", title, err)
		}
	}

	// Auto-create default KPIs
	defaultKPIs := []struct {
		name   string
		target float64
		unit   string
	}{
		{name: "Organic Monthly Traffic Target", target: 10000, unit: "visitors"},
		{name: "Google Search Click-Through Rate", target: 5.0, unit: "%"},
	}
	for _, k := range defaultKPIs {
		if _, err := s.AddProjectKPI(ctx, p.ID, k.name, k.target, k.unit); err != nil {
			log.Printf("CreateProject: warning: failed to auto-create KPI %q: %v", k.name, err)
		}
	}

	return p, nil
}

func (s *ProjectSvc) DeleteProject(ctx context.Context, id int64) (bool, error) {
	return s.repo.DeleteProject(ctx, id)
}

func (s *ProjectSvc) GetProject(ctx context.Context, id int64) (*domain.Project, error) {
	return s.repo.GetProject(ctx, id)
}

func (s *ProjectSvc) ListProjects(ctx context.Context) ([]*domain.Project, error) {
	return s.repo.ListProjects(ctx)
}

func (s *ProjectSvc) AddTask(ctx context.Context, projectID int64, title string) (*domain.Task, error) {
	t := &domain.Task{ProjectID: projectID, Title: title, Status: "todo"}
	if err := s.repo.AddTask(ctx, t); err != nil {
		return nil, fmt.Errorf("add task: %w", err)
	}
	return t, nil
}

func (s *ProjectSvc) UpdateTaskStatus(ctx context.Context, taskID int64, status string) error {
	return s.repo.UpdateTaskStatus(ctx, taskID, status)
}

func (s *ProjectSvc) CreateClientBrief(ctx context.Context, projectID int64, notes, competitors, audience, positioning string) (*domain.ClientBrief, error) {
	cb := &domain.ClientBrief{
		ProjectID:            projectID,
		DiscoveryNotes:       notes,
		CompetitorAnalysis:   competitors,
		AudienceProfile:      audience,
		PositioningStatement: positioning,
	}
	if err := s.repo.CreateClientBrief(ctx, cb); err != nil {
		return nil, fmt.Errorf("create client brief: %w", err)
	}
	return cb, nil
}

func (s *ProjectSvc) GetClientBrief(ctx context.Context, projectID int64) (*domain.ClientBrief, error) {
	return s.repo.GetClientBrief(ctx, projectID)
}

func (s *ProjectSvc) AddProjectKPI(ctx context.Context, projectID int64, name string, target float64, unit string) (*domain.ProjectKPI, error) {
	k := &domain.ProjectKPI{
		ProjectID:   projectID,
		Name:        name,
		TargetValue: target,
		Unit:        unit,
	}
	if err := s.repo.AddProjectKPI(ctx, k); err != nil {
		return nil, fmt.Errorf("add project kpi: %w", err)
	}
	return k, nil
}

func (s *ProjectSvc) UpdateProjectKPIValue(ctx context.Context, kpiID int64, val float64) error {
	return s.repo.UpdateProjectKPIValue(ctx, kpiID, val)
}

func (s *ProjectSvc) AddMeetingNote(ctx context.Context, projectID int64, title, summary string, items []string, scheduledAt time.Time) (*domain.MeetingNote, error) {
	mn := &domain.MeetingNote{
		ProjectID:   projectID,
		Title:       title,
		Summary:     summary,
		ActionItems: items,
		ScheduledAt: scheduledAt,
	}
	if err := s.repo.AddMeetingNote(ctx, mn); err != nil {
		return nil, fmt.Errorf("add meeting note: %w", err)
	}
	return mn, nil
}

func (s *ProjectSvc) GetMeetingNotes(ctx context.Context, projectID int64) ([]*domain.MeetingNote, error) {
	return s.repo.GetMeetingNotes(ctx, projectID)
}

func (s *ProjectSvc) UpdateProject(ctx context.Context, id int64, name, phase, status, budget, requirements string, date *time.Time, assignedTo *int64, verificationPhase int) (*domain.Project, error) {
	p, err := s.repo.GetProject(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("find project: %w", err)
	}
	if name != "" {
		p.Name = name
	}
	if phase != "" {
		p.Phase = phase
	}
	if status != "" {
		p.Status = status
	}
	if budget != "" {
		p.Budget = budget
	}
	if requirements != "" {
		p.Requirements = requirements
	}
	if date != nil {
		p.DeliveryDate = date
	}
	if assignedTo != nil {
		p.AssignedTo = assignedTo
	}
	if verificationPhase != 0 {
		p.VerificationPhase = verificationPhase
	}
	if err := s.repo.UpdateProject(ctx, p); err != nil {
		return nil, fmt.Errorf("update project query: %w", err)
	}
	return p, nil
}

var _ domain.ProjectService = (*ProjectSvc)(nil)

func (s *ProjectSvc) ListTasks(ctx context.Context, projectID int64) ([]*domain.Task, error) {
	return s.repo.ListTasks(ctx, projectID)
}

func (s *ProjectSvc) GetProjectKPIs(ctx context.Context, projectID int64) ([]*domain.ProjectKPI, error) {
	return s.repo.GetProjectKPIs(ctx, projectID)
}
