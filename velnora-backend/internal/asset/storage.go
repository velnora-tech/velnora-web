package asset

import (
	"context"
	"fmt"
	"io"
	"os"
	"path/filepath"
)

// LocalStorageProvider stores files in a local directory.
type LocalStorageProvider struct {
	basePath string
}

// NewLocalStorageProvider creates a local storage provider.
func NewLocalStorageProvider(basePath string) *LocalStorageProvider {
	return &LocalStorageProvider{basePath: basePath}
}

// Upload saves a file to the local filesystem.
func (lsp *LocalStorageProvider) Upload(ctx context.Context, filename string, data io.Reader) (key string, err error) {
	if !filepath.IsLocal(filename) {
		return "", fmt.Errorf("invalid storage key")
	}
	path := filepath.Join(lsp.basePath, filename)
	if err := os.MkdirAll(filepath.Dir(path), 0755); err != nil {
		return "", fmt.Errorf("mkdir: %w", err)
	}
	f, err := os.Create(path)
	if err != nil {
		return "", fmt.Errorf("create file: %w", err)
	}
	defer f.Close()
	if _, err := io.Copy(f, data); err != nil {
		return "", fmt.Errorf("write file: %w", err)
	}
	return filename, nil
}

// Delete removes a file from the local filesystem.
func (lsp *LocalStorageProvider) Delete(ctx context.Context, key string) error {
	path := filepath.Join(lsp.basePath, key)
	if err := os.Remove(path); err != nil {
		return fmt.Errorf("delete file: %w", err)
	}
	return nil
}

func (lsp *LocalStorageProvider) Open(key string) (*os.File, error) {
	if !filepath.IsLocal(key) {
		return nil, fmt.Errorf("invalid storage key")
	}
	return os.Open(filepath.Join(lsp.basePath, key))
}

// DownloadURL returns a local file path.
func (lsp *LocalStorageProvider) DownloadURL(ctx context.Context, key string) string {
	return filepath.Join(lsp.basePath, key)
}

// S3StorageProvider is a stub for S3 storage (not implemented yet).
type S3StorageProvider struct {
	bucket string
	region string
}

// NewS3StorageProvider creates an S3 storage provider stub.
func NewS3StorageProvider(bucket, region string) *S3StorageProvider {
	return &S3StorageProvider{bucket: bucket, region: region}
}

// Upload is a stub that returns an error.
func (s3 *S3StorageProvider) Upload(ctx context.Context, filename string, data io.Reader) (key string, err error) {
	return "", fmt.Errorf("S3 upload not implemented")
}

// Delete is a stub that returns an error.
func (s3 *S3StorageProvider) Delete(ctx context.Context, key string) error {
	return fmt.Errorf("S3 delete not implemented")
}

// DownloadURL is a stub that returns a placeholder.
func (s3 *S3StorageProvider) DownloadURL(ctx context.Context, key string) string {
	return fmt.Sprintf("https://%s.s3.%s.amazonaws.com/%s", s3.bucket, s3.region, key)
}
