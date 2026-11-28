package service

import (
	"context"
	"fmt"
	"log/slog"
	"path/filepath"
	"strings"
	"time"

	chiMiddleware "github.com/go-chi/chi/v5/middleware"
	"github.com/google/uuid"
	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/storage/s3"
)

// FileSvc coordinates database metadata tracking and object storage operations.
type FileSvc struct {
	repo    domain.FileRepository
	storage s3.StorageProvider
}

// NewFileSvc creates a new FileSvc instance.
func NewFileSvc(repo domain.FileRepository, storage s3.StorageProvider) *FileSvc {
	return &FileSvc{repo: repo, storage: storage}
}

// Upload performs single file upload validation, S3 storage, and metadata recording.
func (s *FileSvc) Upload(ctx context.Context, input *domain.UploadFileInput) (*domain.File, error) {
	startTime := time.Now()
	out, err := s.storage.Upload(ctx, &s3.UploadInput{
		Reader:      input.Reader,
		Filename:    input.Filename,
		Size:        input.Size,
		ContentType: input.ContentType,
		FolderPath:  input.FolderPath,
	})
	if err != nil {
		return nil, fmt.Errorf("storage upload: %w", err)
	}

	f := &domain.File{
		Key:              out.Key,
		Bucket:           out.Bucket,
		OriginalFilename: input.Filename,
		ContentType:      out.ContentType,
		ContentLength:    out.Size,
		Checksum:         &out.Checksum,
		FolderPath:       input.FolderPath,
		UploadedBy:       input.UploadedBy,
	}

	if err := s.repo.Create(ctx, f); err != nil {
		// Clean up the uploaded object from S3 if database record creation fails
		_ = s.storage.Delete(ctx, out.Key)
		return nil, fmt.Errorf("database create: %w", err)
	}

	duration := time.Since(startTime)
	reqID := chiMiddleware.GetReqID(ctx)

	userStr := "system"
	if f.UploadedBy != nil {
		userStr = fmt.Sprintf("User %d", *f.UploadedBy)
	}
	msg := fmt.Sprintf("File uploaded: %s -> Key: %s (%d bytes) by %s", f.OriginalFilename, f.Key, out.Size, userStr)

	slog.InfoContext(ctx, msg,
		"upload_time", startTime.Format(time.RFC3339),
		"file_size", out.Size,
		"request_id", reqID,
		"user_id", f.UploadedBy,
		"bucket", out.Bucket,
		"key", out.Key,
		"duration_ms", duration.Milliseconds(),
	)

	f.URL = out.URL
	return f, nil
}

// UploadMultiple uploads multiple files, rolling back (deleting) all uploads if any file fails.
func (s *FileSvc) UploadMultiple(ctx context.Context, inputs []*domain.UploadFileInput) ([]*domain.File, error) {
	files := make([]*domain.File, 0, len(inputs))
	for _, in := range inputs {
		f, err := s.Upload(ctx, in)
		if err != nil {
			// Rollback all previously successfully uploaded files
			for _, uploadedFile := range files {
				_ = s.storage.Delete(ctx, uploadedFile.Key)
				_ = s.repo.HardDelete(ctx, uploadedFile.ID)
			}
			return nil, fmt.Errorf("multiple upload failed at file '%s': %w", in.Filename, err)
		}
		files = append(files, f)
	}
	return files, nil
}

// GetFile retrieves file metadata and generates a fresh pre-signed download URL.
func (s *FileSvc) GetFile(ctx context.Context, id int64) (*domain.File, error) {
	f, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("get file metadata: %w", err)
	}

	url, err := s.storage.GetPresignedDownloadURL(ctx, f.Key, 15*time.Minute)
	if err != nil {
		return nil, fmt.Errorf("presign download URL: %w", err)
	}
	f.URL = url

	return f, nil
}

// DeleteFile deletes the object from S3 storage and applies a soft-delete in the database.
func (s *FileSvc) DeleteFile(ctx context.Context, id int64) error {
	startTime := time.Now()
	f, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return fmt.Errorf("get file metadata: %w", err)
	}

	// Delete from S3 storage
	if err := s.storage.Delete(ctx, f.Key); err != nil {
		return fmt.Errorf("storage delete: %w", err)
	}

	// Soft-delete database metadata
	if err := s.repo.Delete(ctx, id); err != nil {
		return fmt.Errorf("database soft delete: %w", err)
	}

	duration := time.Since(startTime)
	reqID := chiMiddleware.GetReqID(ctx)

	deleteUserStr := "system"
	if f.UploadedBy != nil {
		deleteUserStr = fmt.Sprintf("User %d", *f.UploadedBy)
	}
	deleteMsg := fmt.Sprintf("File deleted: Key: %s by %s", f.Key, deleteUserStr)

	slog.InfoContext(ctx, deleteMsg,
		"delete_time", startTime.Format(time.RFC3339),
		"request_id", reqID,
		"user_id", f.UploadedBy,
		"key", f.Key,
		"duration_ms", duration.Milliseconds(),
	)

	return nil
}

// GetPresignedDownloadURL generates a pre-signed download URL for a file ID.
func (s *FileSvc) GetPresignedDownloadURL(ctx context.Context, id int64, expires time.Duration) (string, error) {
	f, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return "", fmt.Errorf("get file metadata: %w", err)
	}
	return s.storage.GetPresignedDownloadURL(ctx, f.Key, expires)
}

// GetPresignedUploadURL generates a pre-signed upload URL for a new file.
func (s *FileSvc) GetPresignedUploadURL(ctx context.Context, folderPath, filename, contentType string, expires time.Duration) (string, error) {
	cleanName := s3.SanitizeFilename(filename)
	cleanFolder := strings.Trim(folderPath, "/")

	uid := uuid.New().String()
	ext := filepath.Ext(cleanName)
	uniqueFilename := uid + ext

	var key string
	if cleanFolder != "" {
		key = cleanFolder + "/" + uniqueFilename
	} else {
		key = uniqueFilename
	}

	return s.storage.GetPresignedUploadURL(ctx, key, expires)
}

var _ domain.FileService = (*FileSvc)(nil)
