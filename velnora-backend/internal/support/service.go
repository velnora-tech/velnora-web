package support

import (
	"context"
	"fmt"
)

// Service containing support ticket business logic.
type Service struct {
	repo *Repository
}

// NewService creates a new support service.
func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

// CreateTicket opens a new support ticket.
func (s *Service) CreateTicket(ctx context.Context, projectID int64, subject string, createdBy int64) (*SupportTicket, error) {
	t := &SupportTicket{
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

// GetTicket returns a support ticket by id.
func (s *Service) GetTicket(ctx context.Context, id int64) (*SupportTicket, error) {
	return s.repo.GetTicket(ctx, id)
}

// ListTickets lists all tickets for a project.
func (s *Service) ListTickets(ctx context.Context, projectID int64) ([]*SupportTicket, error) {
	return s.repo.ListTicketsByProject(ctx, projectID)
}

// UpdateTicketStatus updates the status of a ticket.
func (s *Service) UpdateTicketStatus(ctx context.Context, id int64, status string) error {
	return s.repo.UpdateTicketStatus(ctx, id, status)
}

// CreateMessage creates a conversation message under a support ticket.
func (s *Service) CreateMessage(ctx context.Context, ticketID int64, senderID int64, message string) (*TicketMessage, error) {
	m := &TicketMessage{
		TicketID: ticketID,
		SenderID: senderID,
		Message:  message,
	}
	if err := s.repo.CreateMessage(ctx, m); err != nil {
		return nil, fmt.Errorf("create ticket message: %w", err)
	}
	return m, nil
}

// ListMessages lists conversation messages for a ticket.
func (s *Service) ListMessages(ctx context.Context, ticketID int64) ([]*TicketMessage, error) {
	return s.repo.ListMessagesByTicket(ctx, ticketID)
}
