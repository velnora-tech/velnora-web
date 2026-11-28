package repository

import (
	"context"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/velnora/velnora-backend/internal/domain"
)

// HRRepo implements domain.HRRepository using PostgreSQL.
type HRRepo struct{ pool *pgxpool.Pool }

func NewHRRepo(pool *pgxpool.Pool) *HRRepo { return &HRRepo{pool: pool} }

func (r *HRRepo) CheckIn(ctx context.Context, userID int64) error {
	return pgx.BeginFunc(ctx, r.pool, func(tx pgx.Tx) error {
		// Serialize check-ins for the same user so retries cannot open two shifts.
		var id int64
		if err := tx.QueryRow(ctx, `SELECT id FROM users WHERE id = $1 FOR UPDATE`, userID).Scan(&id); err != nil {
			return err
		}
		_, err := tx.Exec(ctx, `
			INSERT INTO attendance_logs (user_id, check_in, status)
			SELECT $1, now(), 'Present'
			WHERE NOT EXISTS (SELECT 1 FROM attendance_logs WHERE user_id = $1 AND check_out IS NULL)
		`, id)
		return err
	})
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
	return logs, rows.Err()
}

func (r *HRRepo) GetTeamAttendanceDay(ctx context.Context, start, end time.Time) ([]domain.TeamAttendanceDay, error) {
	rows, err := r.pool.Query(ctx, `
		WITH shifts AS (
			SELECT user_id, min(check_in) AS first_check_in,
				CASE WHEN bool_and(check_out IS NOT NULL) THEN max(check_out) END AS last_check_out
			FROM attendance_logs
			WHERE check_in >= $1 AND check_in < $2
			GROUP BY user_id
		)
		SELECT u.id, COALESCE(NULLIF(u.name, ''), u.email), u.role, s.first_check_in, s.last_check_out
		FROM users u
		LEFT JOIN shifts s ON s.user_id = u.id
		WHERE u.role IN ('employee', 'team', 'hr', 'admin')
			AND (u.removed_at IS NULL OR s.user_id IS NOT NULL)
		ORDER BY s.first_check_in IS NULL, lower(COALESCE(NULLIF(u.name, ''), u.email)), u.id
	`, start, end)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	records := make([]domain.TeamAttendanceDay, 0)
	for rows.Next() {
		var record domain.TeamAttendanceDay
		if err := rows.Scan(&record.UserID, &record.Name, &record.Role, &record.CheckIn, &record.CheckOut); err != nil {
			return nil, err
		}
		records = append(records, record)
	}
	return records, rows.Err()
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
	result, err := r.pool.Exec(ctx, `UPDATE leave_requests SET status = $1 WHERE id = $2 AND status = 'pending'`, status, id)
	if err == nil && result.RowsAffected() == 0 {
		return pgx.ErrNoRows
	}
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
	return out, rows.Err()
}

var _ domain.HRRepository = (*HRRepo)(nil)
