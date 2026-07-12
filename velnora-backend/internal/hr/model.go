package hr

import "time"

type AttendanceLog struct {
    ID        int64      `json:"id" db:"id"`
    UserID    int64      `json:"user_id" db:"user_id"`
    CheckIn   *time.Time `json:"check_in" db:"check_in"`
    CheckOut  *time.Time `json:"check_out" db:"check_out"`
    Status    string     `json:"status" db:"status"`
    CreatedAt time.Time  `json:"created_at" db:"created_at"`
}

type LeaveRequest struct {
    ID        int64     `json:"id" db:"id"`
    UserID    int64     `json:"user_id" db:"user_id"`
    StartDate string    `json:"start_date" db:"start_date"` // YYYY-MM-DD
    EndDate   string    `json:"end_date" db:"end_date"`     // YYYY-MM-DD
    LeaveType string    `json:"leave_type" db:"leave_type"`
    Reason    string    `json:"reason" db:"reason"`
    Status    string    `json:"status" db:"status"`
    CreatedAt time.Time `json:"created_at" db:"created_at"`
}
