package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/velnora/velnora-backend/internal/domain"
)

// FileRepo implements domain.FileRepository using PostgreSQL.
type FileRepo struct {
	pool *pgxpool.Pool
}

// NewFileRepo creates a new FileRepo backed by the connection pool.
func NewFileRepo(pool *pgxpool.Pool) *FileRepo {
	return &FileRepo{pool: pool}
}

// Create inserts file metadata into the files table.
func (r *FileRepo) Create(ctx context.Context, f *domain.File) error {
	row := r.pool.QueryRow(ctx, `
		INSERT INTO files (key, bucket, original_filename, content_type, content_length, checksum, folder_path, uploaded_by)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		RETURNING id, created_at
	`, f.Key, f.Bucket, f.OriginalFilename, f.ContentType, f.ContentLength, f.Checksum, f.FolderPath, f.UploadedBy)
	return row.Scan(&f.ID, &f.CreatedAt)
}

// GetByID retrieves a single file metadata object by ID if not soft deleted.
func (r *FileRepo) GetByID(ctx context.Context, id int64) (*domain.File, error) {
	f := &domain.File{}
	err := r.pool.QueryRow(ctx, `
		SELECT id, key, bucket, original_filename, content_type, content_length, checksum, folder_path, uploaded_by, created_at, deleted_at
		FROM files WHERE id = $1 AND deleted_at IS NULL
	`, id).Scan(&f.ID, &f.Key, &f.Bucket, &f.OriginalFilename, &f.ContentType, &f.ContentLength, &f.Checksum, &f.FolderPath, &f.UploadedBy, &f.CreatedAt, &f.DeletedAt)
	if err != nil {
		return nil, fmt.Errorf("get file by id: %w", err)
	}
	return f, nil
}

// GetByKey retrieves a file metadata object by its S3 key.
func (r *FileRepo) GetByKey(ctx context.Context, key string) (*domain.File, error) {
	f := &domain.File{}
	err := r.pool.QueryRow(ctx, `
		SELECT id, key, bucket, original_filename, content_type, content_length, checksum, folder_path, uploaded_by, created_at, deleted_at
		FROM files WHERE key = $1 AND deleted_at IS NULL
	`, key).Scan(&f.ID, &f.Key, &f.Bucket, &f.OriginalFilename, &f.ContentType, &f.ContentLength, &f.Checksum, &f.FolderPath, &f.UploadedBy, &f.CreatedAt, &f.DeletedAt)
	if err != nil {
		return nil, fmt.Errorf("get file by key: %w", err)
	}
	return f, nil
}

// Delete sets the deleted_at timestamp (soft-delete).
func (r *FileRepo) Delete(ctx context.Context, id int64) error {
	_, err := r.pool.Exec(ctx, `
		UPDATE files SET deleted_at = NOW() WHERE id = $1
	`, id)
	if err != nil {
		return fmt.Errorf("soft delete file: %w", err)
	}
	return nil
}

// HardDelete removes the database record completely.
func (r *FileRepo) HardDelete(ctx context.Context, id int64) error {
	_, err := r.pool.Exec(ctx, `
		DELETE FROM files WHERE id = $1
	`, id)
	if err != nil {
		return fmt.Errorf("hard delete file: %w", err)
	}
	return nil
}

var _ domain.FileRepository = (*FileRepo)(nil)
