package service

import (
	"context"
	"time"

	"github.com/velnora/velnora-backend/internal/domain"
)

type HRSvc struct {
	repo domain.HRRepository
}

func NewHRSvc(repo domain.HRRepository) *HRSvc {
	return &HRSvc{repo: repo}
}

func (s *HRSvc) CheckIn(ctx context.Context, userID int64) error {
	return s.repo.CheckIn(ctx, userID)
}

func (s *HRSvc) CheckOut(ctx context.Context, userID int64) error {
	return s.repo.CheckOut(ctx, userID)
}

func (s *HRSvc) GetAttendance(ctx context.Context, userID int64) ([]domain.AttendanceLog, error) {
	return s.repo.GetAttendance(ctx, userID)
}

func (s *HRSvc) GetTeamAttendanceDay(ctx context.Context, start, end time.Time) ([]domain.TeamAttendanceDay, error) {
	return s.repo.GetTeamAttendanceDay(ctx, start, end)
}

func (s *HRSvc) RequestLeave(ctx context.Context, req *domain.LeaveRequest) error {
	return s.repo.CreateLeaveRequest(ctx, req)
}

func (s *HRSvc) GetLeaveRequests(ctx context.Context, userID int64) ([]domain.LeaveRequest, error) {
	return s.repo.GetLeaveRequests(ctx, userID)
}

func (s *HRSvc) GetAllLeaveRequests(ctx context.Context) ([]domain.LeaveRequest, error) {
	return s.repo.GetAllLeaveRequests(ctx)
}

func (s *HRSvc) UpdateLeaveStatus(ctx context.Context, id int64, status string) error {
	return s.repo.UpdateLeaveStatus(ctx, id, status)
}

var _ domain.HRService = (*HRSvc)(nil)
