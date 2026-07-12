package asset

import "time"

// Asset represents an uploaded file (document, design, code, etc).
type Asset struct {
	ID         int64     `db:"id" json:"id"`
	ProjectID  int64     `db:"project_id" json:"project_id"`
	Filename   string    `db:"filename" json:"filename"`
	S3Key      *string   `db:"s3_key" json:"s3_key"`
	UploadedBy *int64    `db:"uploaded_by" json:"uploaded_by"`
	Status     string    `db:"status" json:"status"`
	CreatedAt  time.Time `db:"created_at" json:"created_at"`
}

