package s3

import (
	"context"
	"time"
)

// MockStorageProvider mock implementation of the StorageProvider interface for unit testing.
type MockStorageProvider struct {
	UploadFn                  func(ctx context.Context, input *UploadInput) (*UploadOutput, error)
	DeleteFn                  func(ctx context.Context, key string) error
	GetPresignedDownloadURLFn func(ctx context.Context, key string, expires time.Duration) (string, error)
	GetPresignedUploadURLFn   func(ctx context.Context, key string, expires time.Duration) (string, error)
}

// Upload delegates call to UploadFn or returns mock output.
func (m *MockStorageProvider) Upload(ctx context.Context, input *UploadInput) (*UploadOutput, error) {
	if m.UploadFn != nil {
		return m.UploadFn(ctx, input)
	}
	return &UploadOutput{
		Key:         input.FolderPath + "/" + input.Filename,
		URL:         "https://mock-bucket.s3.amazonaws.com/" + input.Filename,
		Bucket:      "mock-bucket",
		ContentType: input.ContentType,
		Size:        input.Size,
		Checksum:    "mock-md5-checksum",
	}, nil
}

// Delete delegates call to DeleteFn or returns nil.
func (m *MockStorageProvider) Delete(ctx context.Context, key string) error {
	if m.DeleteFn != nil {
		return m.DeleteFn(ctx, key)
	}
	return nil
}

// GetPresignedDownloadURL delegates call to GetPresignedDownloadURLFn or returns mock URL.
func (m *MockStorageProvider) GetPresignedDownloadURL(ctx context.Context, key string, expires time.Duration) (string, error) {
	if m.GetPresignedDownloadURLFn != nil {
		return m.GetPresignedDownloadURLFn(ctx, key, expires)
	}
	return "https://mock-bucket.s3.amazonaws.com/" + key + "?expires=" + expires.String(), nil
}

// GetPresignedUploadURL delegates call to GetPresignedUploadURLFn or returns mock URL.
func (m *MockStorageProvider) GetPresignedUploadURL(ctx context.Context, key string, expires time.Duration) (string, error) {
	if m.GetPresignedUploadURLFn != nil {
		return m.GetPresignedUploadURLFn(ctx, key, expires)
	}
	return "https://mock-bucket.s3.amazonaws.com/" + key + "?uploads&expires=" + expires.String(), nil
}

var _ StorageProvider = (*MockStorageProvider)(nil)
