package crm

import (
	"context"
	"fmt"

	"github.com/velnora/velnora-backend/internal/project"
)

// Service contains CRM business logic.
type Service struct{
	repo *Repository
	projectSvc *project.Service
}

// NewService creates a new CRM service. Optionally provide a project service to auto-create projects when leads are won.
func NewService(repo *Repository, projectSvc *project.Service) *Service {
	return &Service{repo: repo, projectSvc: projectSvc}
}

// CreateLead creates a new lead.
func (s *Service) CreateLead(ctx context.Context, name, email, company string) (*Lead, error) {
	l := &Lead{Name: name, Email: email, Company: company, Status: "new"}
	if err := s.repo.CreateLead(ctx, l); err != nil {
		return nil, fmt.Errorf("create lead: %w", err)
	}
	return l, nil
}

// ListLeads returns all leads.
func (s *Service) ListLeads(ctx context.Context) ([]*Lead, error) {
	return s.repo.ListLeads(ctx)
}

// MarkAsWon sets the lead's status to 'won' and (TODO) creates a project.
func (s *Service) MarkAsWon(ctx context.Context, leadID int64) error {
	if err := s.repo.UpdateLeadStatus(ctx, leadID, "won"); err != nil {
		return fmt.Errorf("mark as won: %w", err)
	}
	// If a project service is wired, attempt to create a project.
	if s.projectSvc != nil {
		// Look up the lead to use company/name info for project
		lead, err := s.repo.GetLeadByID(ctx, leadID)
		if err != nil {
			return fmt.Errorf("mark as won, get lead: %w", err)
		}
		// For now, client_id is unknown; create project with client_id = 0 (nullable) and lead.Company as name
		if _, err := s.projectSvc.CreateProject(ctx, 0, lead.Company+" - "+lead.Name); err != nil {
			return fmt.Errorf("mark as won, create project: %w", err)
		}
	}
	return nil
}
