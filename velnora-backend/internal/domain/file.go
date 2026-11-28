package domain

import (
	"context"
	"io"
	"time"
)

// File represents a tracked file object stored in object storage (e.g. S3).
type File struct {
	ID               int64      `json:"id"`
	Key              string     `json:"key"`
	Bucket           string     `json:"bucket"`
	OriginalFilename string     `json:"original_filename"`
	ContentType      string     `json:"content_type"`
	ContentLength    int64      `json:"content_length"`
	Checksum         *string    `json:"checksum,omitempty"`
	FolderPath       string     `json:"folder_path"`
	UploadedBy       *int64     `json:"uploaded_by,omitempty"`
	CreatedAt        time.Time  `json:"created_at"`
	DeletedAt        *time.Time `json:"deleted_at,omitempty"`
	URL              string     `json:"url,omitempty"` // Dynamically generated/presigned download URL
}

// UploadFileInput contains the necessary data to perform validation and upload files.
type UploadFileInput struct {
	Reader      io.Reader
	Filename    string
	Size        int64
	ContentType string
	FolderPath  string
	UploadedBy  *int64
}

// FileRepository defines the repository interface to manage file database metadata.
type FileRepository interface {
	Create(ctx context.Context, f *File) error
	GetByID(ctx context.Context, id int64) (*File, error)
	GetByKey(ctx context.Context, key string) (*File, error)
	Delete(ctx context.Context, id int64) error // Soft-delete (updates deleted_at)
	HardDelete(ctx context.Context, id int64) error
}

// FileService defines the service interface containing S3 operations, validations, and database tracking.
type FileService interface {
	Upload(ctx context.Context, input *UploadFileInput) (*File, error)
	UploadMultiple(ctx context.Context, inputs []*UploadFileInput) ([]*File, error)
	GetFile(ctx context.Context, id int64) (*File, error)
	DeleteFile(ctx context.Context, id int64) error
	GetPresignedDownloadURL(ctx context.Context, id int64, expires time.Duration) (string, error)
	GetPresignedUploadURL(ctx context.Context, folderPath, filename, contentType string, expires time.Duration) (string, error)
}
