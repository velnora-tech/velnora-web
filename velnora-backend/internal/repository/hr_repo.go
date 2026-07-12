package repository

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/velnora/velnora-backend/internal/domain"
)

// HRRepo implements domain.HRRepository using PostgreSQL.
type HRRepo struct{ pool *pgxpool.Pool }

func NewHRRepo(pool *pgxpool.Pool) *HRRepo { return &HRRepo{pool: pool} }

func (r *HRRepo) CheckIn(ctx context.Context, userID int64) error {
	_, err := r.pool.Exec(ctx, `
		INSERT INTO attendance_logs (user_id, check_in, status)
		VALUES ($1, now(), 'Present')
	`, userID)
	return err
}

func (r *HRRepo) CheckOut(ctx context.Context, userID int64) error {
	_, err := r.pool.Exec(ctx, `
		UPDATE attendance_logs
		SET check_out = now()
		WHERE user_id = $1 AND check_out IS NULL
	`, userID)
	return err
}

func (r *HRRepo) GetAttendance(ctx context.Context, userID int64) ([]domain.AttendanceLog, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, user_id, check_in, check_out, status, created_at
		FROM attendance_logs WHERE user_id = $1 ORDER BY created_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var logs []domain.AttendanceLog
	for rows.Next() {
		var l domain.AttendanceLog
		if err := rows.Scan(&l.ID, &l.UserID, &l.CheckIn, &l.CheckOut, &l.Status, &l.CreatedAt); err != nil {
			return nil, err
		}
		logs = append(logs, l)
	}
	return logs, nil
}

func (r *HRRepo) CreateLeaveRequest(ctx context.Context, req *domain.LeaveRequest) error {
	return r.pool.QueryRow(ctx, `
		INSERT INTO leave_requests (user_id, start_date, end_date, leave_type, reason, status)
		VALUES ($1, $2, $3, $4, $5, 'pending')
		RETURNING id, created_at
	`, req.UserID, req.StartDate, req.EndDate, req.LeaveType, req.Reason).Scan(&req.ID, &req.CreatedAt)
}

func (r *HRRepo) GetLeaveRequests(ctx context.Context, userID int64) ([]domain.LeaveRequest, error) {
	return r.queryLeaveRequests(ctx, `
		SELECT id, user_id, start_date::text, end_date::text, leave_type, reason, status, created_at
		FROM leave_requests WHERE user_id = $1 ORDER BY created_at DESC
	`, userID)
}

func (r *HRRepo) GetAllLeaveRequests(ctx context.Context) ([]domain.LeaveRequest, error) {
	return r.queryLeaveRequests(ctx, `
		SELECT id, user_id, start_date::text, end_date::text, leave_type, reason, status, created_at
		FROM leave_requests ORDER BY created_at DESC
	`)
}

func (r *HRRepo) UpdateLeaveStatus(ctx context.Context, id int64, status string) error {
	_, err := r.pool.Exec(ctx, `UPDATE leave_requests SET status = $1 WHERE id = $2`, status, id)
	return err
}

// queryLeaveRequests is a private helper to avoid duplicate scan logic.
func (r *HRRepo) queryLeaveRequests(ctx context.Context, query string, args ...any) ([]domain.LeaveRequest, error) {
	rows, err := r.pool.Query(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []domain.LeaveRequest
	for rows.Next() {
		var req domain.LeaveRequest
		if err := rows.Scan(&req.ID, &req.UserID, &req.StartDate, &req.EndDate, &req.LeaveType, &req.Reason, &req.Status, &req.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, req)
	}
	return out, nil
}

var _ domain.HRRepository = (*HRRepo)(nil)
