package service

import (
	"context"
	"fmt"
	"io"

	"github.com/velnora/velnora-backend/internal/domain"
)

type AssetSvc struct {
	repo     domain.AssetRepository
	storage  domain.StorageProvider
	notifier domain.Notifier
}

func NewAssetSvc(repo domain.AssetRepository, storage domain.StorageProvider, notifier domain.Notifier) *AssetSvc {
	return &AssetSvc{repo: repo, storage: storage, notifier: notifier}
}

func (s *AssetSvc) UploadAsset(ctx context.Context, projectID int64, filename string, data io.Reader, uploadedBy *int64) (*domain.Asset, error) {
	key, err := s.storage.Upload(ctx, filename, data)
	if err != nil {
		return nil, fmt.Errorf("upload to storage: %w", err)
	}
	a := &domain.Asset{
		ProjectID:  projectID,
		Filename:   filename,
		S3Key:      &key,
		UploadedBy: uploadedBy,
		Status:     "pending",
	}
	if err := s.repo.CreateAsset(ctx, a); err != nil {
		return nil, fmt.Errorf("create asset: %w", err)
	}

	if s.notifier != nil {
		subject := fmt.Sprintf("Asset uploaded: %s", filename)
		body := fmt.Sprintf("New asset %s uploaded to project %d", filename, projectID)
		_ = s.notifier.Send("admin@velnora.local", subject, body)
	}
	return a, nil
}

func (s *AssetSvc) GetAsset(ctx context.Context, id int64) (*domain.Asset, error) {
	return s.repo.GetAsset(ctx, id)
}

func (s *AssetSvc) ListAssets(ctx context.Context, projectID int64) ([]*domain.Asset, error) {
	return s.repo.ListAssetsByProject(ctx, projectID)
}

func (s *AssetSvc) ListLibrary(ctx context.Context, filter domain.AssetLibraryFilter) (domain.AssetLibraryPage, error) {
	return s.repo.ListLibrary(ctx, filter)
}

func (s *AssetSvc) ApproveAsset(ctx context.Context, id int64) error {
	if err := s.repo.UpdateAssetStatus(ctx, id, "approved"); err != nil {
		return fmt.Errorf("approve asset: %w", err)
	}
	if s.notifier != nil {
		_ = s.notifier.Send("admin@velnora.local", "Asset approved", fmt.Sprintf("Asset %d has been approved", id))
	}
	return nil
}

func (s *AssetSvc) RejectAsset(ctx context.Context, id int64) error {
	if err := s.repo.UpdateAssetStatus(ctx, id, "rejected"); err != nil {
		return fmt.Errorf("reject asset: %w", err)
	}
	if s.notifier != nil {
		_ = s.notifier.Send("admin@velnora.local", "Asset rejected", fmt.Sprintf("Asset %d has been rejected", id))
	}
	return nil
}

var _ domain.AssetService = (*AssetSvc)(nil)
