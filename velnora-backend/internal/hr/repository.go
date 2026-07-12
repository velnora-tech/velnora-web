package hr

import (
    "context"
    "github.com/jackc/pgx/v5/pgxpool"
)

type Repository struct {
    db *pgxpool.Pool
}

func NewRepository(db *pgxpool.Pool) *Repository {
    return &Repository{db: db}
}

func (r *Repository) CheckIn(ctx context.Context, userID int64) error {
    _, err := r.db.Exec(ctx, `
        INSERT INTO attendance_logs (user_id, check_in, status)
        VALUES ($1, now(), 'Present')
    `, userID)
    return err
}

func (r *Repository) CheckOut(ctx context.Context, userID int64) error {
    _, err := r.db.Exec(ctx, `
        UPDATE attendance_logs
        SET check_out = now()
        WHERE user_id = $1 AND check_out IS NULL
    `, userID)
    return err
}

func (r *Repository) GetAttendance(ctx context.Context, userID int64) ([]AttendanceLog, error) {
    rows, err := r.db.Query(ctx, `
        SELECT id, user_id, check_in, check_out, status, created_at
        FROM attendance_logs WHERE user_id = $1 ORDER BY created_at DESC
    `, userID)
    if err != nil {
        return nil, err
    }
    defer rows.Close()

    var logs []AttendanceLog
    for rows.Next() {
        var log AttendanceLog
        if err := rows.Scan(&log.ID, &log.UserID, &log.CheckIn, &log.CheckOut, &log.Status, &log.CreatedAt); err != nil {
            return nil, err
        }
        logs = append(logs, log)
    }
    return logs, nil
}

func (r *Repository) CreateLeaveRequest(ctx context.Context, req *LeaveRequest) error {
    return r.db.QueryRow(ctx, `
        INSERT INTO leave_requests (user_id, start_date, end_date, leave_type, reason, status)
        VALUES ($1, $2, $3, $4, $5, 'pending')
        RETURNING id, created_at
    `, req.UserID, req.StartDate, req.EndDate, req.LeaveType, req.Reason).Scan(&req.ID, &req.CreatedAt)
}

func (r *Repository) GetLeaveRequests(ctx context.Context, userID int64) ([]LeaveRequest, error) {
    rows, err := r.db.Query(ctx, `
        SELECT id, user_id, start_date::text, end_date::text, leave_type, reason, status, created_at
        FROM leave_requests WHERE user_id = $1 ORDER BY created_at DESC
    `, userID)
    if err != nil {
        return nil, err
    }
    defer rows.Close()

    var reqs []LeaveRequest
    for rows.Next() {
        var req LeaveRequest
        if err := rows.Scan(&req.ID, &req.UserID, &req.StartDate, &req.EndDate, &req.LeaveType, &req.Reason, &req.Status, &req.CreatedAt); err != nil {
            return nil, err
        }
        reqs = append(reqs, req)
    }
    return reqs, nil
}

func (r *Repository) GetAllLeaveRequests(ctx context.Context) ([]LeaveRequest, error) {
    rows, err := r.db.Query(ctx, `
        SELECT id, user_id, start_date::text, end_date::text, leave_type, reason, status, created_at
        FROM leave_requests ORDER BY created_at DESC
    `)
    if err != nil {
        return nil, err
    }
    defer rows.Close()

    var reqs []LeaveRequest
    for rows.Next() {
        var req LeaveRequest
        if err := rows.Scan(&req.ID, &req.UserID, &req.StartDate, &req.EndDate, &req.LeaveType, &req.Reason, &req.Status, &req.CreatedAt); err != nil {
            return nil, err
        }
        reqs = append(reqs, req)
    }
    return reqs, nil
}

func (r *Repository) UpdateLeaveStatus(ctx context.Context, id int64, status string) error {
    _, err := r.db.Exec(ctx, `
        UPDATE leave_requests SET status = $1 WHERE id = $2
    `, status, id)
    return err
}
