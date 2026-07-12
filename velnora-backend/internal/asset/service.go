package asset

import (
	"context"
	"fmt"
	"io"

	"github.com/velnora/velnora-backend/internal/notification"
)

// StorageProvider handles asset file storage (local or S3).
type StorageProvider interface {
	Upload(ctx context.Context, filename string, data io.Reader) (key string, err error)
	Delete(ctx context.Context, key string) error
	DownloadURL(ctx context.Context, key string) string
}

// Service contains asset business logic.
type Service struct {
	repo      *Repository
	storage   StorageProvider
	notifier  notification.Notifier
}

// NewService creates a new asset service.
func NewService(repo *Repository, storage StorageProvider, notifier notification.Notifier) *Service {
	return &Service{repo: repo, storage: storage, notifier: notifier}
}

// UploadAsset uploads a file and creates an asset record.
func (s *Service) UploadAsset(ctx context.Context, projectID int64, filename string, data io.Reader, uploadedBy *int64) (*Asset, error) {
	key, err := s.storage.Upload(ctx, filename, data)
	if err != nil {
		return nil, fmt.Errorf("upload to storage: %w", err)
	}
	a := &Asset{
		ProjectID:  projectID,
		Filename:   filename,
		S3Key:      &key,
		UploadedBy: uploadedBy,
		Status:     "pending",
	}
	if err := s.repo.CreateAsset(ctx, a); err != nil {
		return nil, fmt.Errorf("create asset: %w", err)
	}
	// Notify on upload
	if s.notifier != nil {
		subject := fmt.Sprintf("Asset uploaded: %s", filename)
		body := fmt.Sprintf("New asset %s uploaded to project %d", filename, projectID)
		_ = s.notifier.Send("admin@velnora.local", subject, body)
	}
	return a, nil
}

// GetAsset retrieves an asset by id.
func (s *Service) GetAsset(ctx context.Context, id int64) (*Asset, error) {
	return s.repo.GetAsset(ctx, id)
}

// ListAssets retrieves all assets for a project.
func (s *Service) ListAssets(ctx context.Context, projectID int64) ([]*Asset, error) {
	return s.repo.ListAssetsByProject(ctx, projectID)
}

// ApproveAsset marks an asset as approved.
func (s *Service) ApproveAsset(ctx context.Context, id int64) error {
	if err := s.repo.UpdateAssetStatus(ctx, id, "approved"); err != nil {
		return fmt.Errorf("approve asset: %w", err)
	}
	if s.notifier != nil {
		_ = s.notifier.Send("admin@velnora.local", "Asset approved", fmt.Sprintf("Asset %d has been approved", id))
	}
	return nil
}

// RejectAsset marks an asset as rejected.
func (s *Service) RejectAsset(ctx context.Context, id int64) error {
	if err := s.repo.UpdateAssetStatus(ctx, id, "rejected"); err != nil {
		return fmt.Errorf("reject asset: %w", err)
	}
	if s.notifier != nil {
		_ = s.notifier.Send("admin@velnora.local", "Asset rejected", fmt.Sprintf("Asset %d has been rejected", id))
	}
	return nil
}

