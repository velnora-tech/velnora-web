package hr

import (
    "context"
)

type Service struct {
    repo *Repository
}

func NewService(repo *Repository) *Service {
    return &Service{repo: repo}
}

func (s *Service) CheckIn(ctx context.Context, userID int64) error {
    return s.repo.CheckIn(ctx, userID)
}

func (s *Service) CheckOut(ctx context.Context, userID int64) error {
    return s.repo.CheckOut(ctx, userID)
}

func (s *Service) GetAttendance(ctx context.Context, userID int64) ([]AttendanceLog, error) {
    return s.repo.GetAttendance(ctx, userID)
}

func (s *Service) RequestLeave(ctx context.Context, req *LeaveRequest) error {
    return s.repo.CreateLeaveRequest(ctx, req)
}

func (s *Service) GetLeaves(ctx context.Context, userID int64) ([]LeaveRequest, error) {
    return s.repo.GetLeaveRequests(ctx, userID)
}

func (s *Service) GetAllLeaves(ctx context.Context) ([]LeaveRequest, error) {
    return s.repo.GetAllLeaveRequests(ctx)
}

func (s *Service) UpdateLeaveStatus(ctx context.Context, id int64, status string) error {
    return s.repo.UpdateLeaveStatus(ctx, id, status)
}
