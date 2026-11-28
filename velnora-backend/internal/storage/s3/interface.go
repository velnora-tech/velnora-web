package s3

import (
	"context"
	"io"
	"time"
)

// UploadInput contains all configuration and data stream details needed to upload a file.
type UploadInput struct {
	Reader      io.Reader
	Filename    string
	Size        int64
	ContentType string
	FolderPath  string // e.g. "projects/123/"
}

// UploadOutput contains metadata returned after a successful S3 upload.
type UploadOutput struct {
	Key         string
	URL         string
	Bucket      string
	ContentType string
	Size        int64
	Checksum    string
}

// StorageProvider is the interface that any object storage client (S3, MinIO, R2, GCP) must implement.
type StorageProvider interface {
	Upload(ctx context.Context, input *UploadInput) (*UploadOutput, error)
	Delete(ctx context.Context, key string) error
	GetPresignedDownloadURL(ctx context.Context, key string, expires time.Duration) (string, error)
	GetPresignedUploadURL(ctx context.Context, key string, expires time.Duration) (string, error)
}
