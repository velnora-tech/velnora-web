package support

import "time"

// SupportTicket represents a client support inquiry or request.
type SupportTicket struct {
	ID        int64     `db:"id" json:"id"`
	ProjectID int64     `db:"project_id" json:"project_id"`
	Subject   string    `db:"subject" json:"subject"`
	Status    string    `db:"status" json:"status"` // open, in_progress, resolved
	CreatedBy int64     `db:"created_by" json:"created_by"`
	CreatedAt time.Time `db:"created_at" json:"created_at"`
}

// TicketMessage represents a message reply under a support ticket.
type TicketMessage struct {
	ID        int64     `db:"id" json:"id"`
	TicketID  int64     `db:"ticket_id" json:"ticket_id"`
	SenderID  int64     `db:"sender_id" json:"sender_id"`
	Message   string    `db:"message" json:"message"`
	CreatedAt time.Time `db:"created_at" json:"created_at"`
}
