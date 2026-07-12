package service

import (
	"context"
	"fmt"

	"github.com/velnora/velnora-backend/internal/domain"
)

type SupportSvc struct {
	repo domain.SupportRepository
}

func NewSupportSvc(repo domain.SupportRepository) *SupportSvc {
	return &SupportSvc{repo: repo}
}

func (s *SupportSvc) CreateTicket(ctx context.Context, projectID int64, subject string, createdBy int64) (*domain.SupportTicket, error) {
	t := &domain.SupportTicket{
		ProjectID: projectID,
		Subject:   subject,
		Status:    "open",
		CreatedBy: createdBy,
	}
	if err := s.repo.CreateTicket(ctx, t); err != nil {
		return nil, fmt.Errorf("create ticket: %w", err)
	}
	return t, nil
}

func (s *SupportSvc) GetTicket(ctx context.Context, id int64) (*domain.SupportTicket, error) {
	return s.repo.GetTicket(ctx, id)
}

func (s *SupportSvc) ListTicketsByProject(ctx context.Context, projectID int64) ([]*domain.SupportTicket, error) {
	return s.repo.ListTicketsByProject(ctx, projectID)
}

func (s *SupportSvc) UpdateTicketStatus(ctx context.Context, id int64, status string) error {
	return s.repo.UpdateTicketStatus(ctx, id, status)
}

func (s *SupportSvc) AddMessage(ctx context.Context, ticketID, senderID int64, message string) (*domain.TicketMessage, error) {
	m := &domain.TicketMessage{
		TicketID: ticketID,
		SenderID: senderID,
		Message:  message,
	}
	if err := s.repo.CreateMessage(ctx, m); err != nil {
		return nil, fmt.Errorf("add message: %w", err)
	}
	return m, nil
}

func (s *SupportSvc) ListMessages(ctx context.Context, ticketID int64) ([]*domain.TicketMessage, error) {
	return s.repo.ListMessagesByTicket(ctx, ticketID)
}

var _ domain.SupportService = (*SupportSvc)(nil)
