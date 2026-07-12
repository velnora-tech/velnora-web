package crm

import "time"

// Client represents a client company.
type Client struct {
	ID          int64     `db:"id" json:"id"`
	Name        string    `db:"name" json:"name"`
	ContactEmail string   `db:"contact_email" json:"contact_email"`
	CreatedAt   time.Time `db:"created_at" json:"created_at"`
}

// Lead represents a sales lead.
type Lead struct {
	ID        int64     `db:"id" json:"id"`
	Name      string    `db:"name" json:"name"`
	Email     string    `db:"email" json:"email"`
	Company   string    `db:"company" json:"company"`
	Status    string    `db:"status" json:"status"`
	CreatedAt time.Time `db:"created_at" json:"created_at"`
}
