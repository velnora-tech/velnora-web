package service

import (
	"context"
	"fmt"

	"github.com/velnora/velnora-backend/internal/domain"
)

type CRMSvc struct {
	repo       domain.CRMRepository
	projectSvc domain.ProjectService
}

func NewCRMSvc(repo domain.CRMRepository, projectSvc domain.ProjectService) *CRMSvc {
	return &CRMSvc{repo: repo, projectSvc: projectSvc}
}

func (s *CRMSvc) CreateLead(ctx context.Context, name, email, company, budget, message string) (*domain.Lead, error) {
	l := &domain.Lead{
		Name:    name,
		Email:   email,
		Company: company,
		Budget:  budget,
		Message: message,
		Status:  "new",
	}
	if err := s.repo.CreateLead(ctx, l); err != nil {
		return nil, fmt.Errorf("create lead: %w", err)
	}
	return l, nil
}

func (s *CRMSvc) ListLeads(ctx context.Context) ([]*domain.Lead, error) {
	return s.repo.ListLeads(ctx)
}

func (s *CRMSvc) GetLead(ctx context.Context, id int64) (*domain.Lead, error) {
	return s.repo.GetLeadByID(ctx, id)
}

func (s *CRMSvc) UpdateLeadStatus(ctx context.Context, id int64, status string) error {
	return s.repo.UpdateLeadStatus(ctx, id, status)
}

func (s *CRMSvc) MarkLeadWon(ctx context.Context, id int64) (*domain.Project, error) {
	if err := s.repo.UpdateLeadStatus(ctx, id, "won"); err != nil {
		return nil, fmt.Errorf("mark as won: %w", err)
	}

	lead, err := s.repo.GetLeadByID(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("mark as won, get lead: %w", err)
	}

	if s.projectSvc != nil {
		p, err := s.projectSvc.CreateProject(ctx, 0, lead.Company+" - "+lead.Name, "", "", nil)
		if err != nil {
			return nil, fmt.Errorf("mark as won, create project: %w", err)
		}
		return p, nil
	}

	return nil, nil
}

var _ domain.CRMService = (*CRMSvc)(nil)
