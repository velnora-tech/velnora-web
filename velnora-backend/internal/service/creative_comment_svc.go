package service

import (
	"context"
	"fmt"
	"time"

	"github.com/velnora/velnora-backend/internal/domain"
)

type CreativeCommentSvc struct {
	repo    domain.CreativeCommentRepository
	storage domain.StorageProvider
}

func NewCreativeCommentSvc(repo domain.CreativeCommentRepository, storage domain.StorageProvider) *CreativeCommentSvc {
	return &CreativeCommentSvc{repo: repo, storage: storage}
}

func (s *CreativeCommentSvc) AddComment(ctx context.Context, input *domain.AddCommentInput) (*domain.CreativeComment, error) {
	c := &domain.CreativeComment{
		CreativeRequestID: input.CreativeRequestID,
		AssetID:           input.AssetID,
		SenderID:          input.SenderID,
		Message:           input.Message,
	}

	if input.Attachment != nil && input.AttachmentName != "" {
		uniqueKey := fmt.Sprintf("comments/%d/%d_comment_%s", input.CreativeRequestID, time.Now().UnixNano(), input.AttachmentName)
		key, err := s.storage.Upload(ctx, uniqueKey, input.Attachment)
		if err != nil {
			return nil, fmt.Errorf("upload comment attachment: %w", err)
		}
		c.AttachmentKey = &key
		c.AttachmentName = &input.AttachmentName
	}

	err := s.repo.CreateComment(ctx, c)
	if err != nil {
		return nil, fmt.Errorf("create comment: %w", err)
	}

	if c.AttachmentKey != nil {
		c.AttachmentURL = s.storage.DownloadURL(ctx, *c.AttachmentKey)
	}

	return c, nil
}

func (s *CreativeCommentSvc) ListCommentsByRequest(ctx context.Context, requestID int64) ([]*domain.CreativeComment, error) {
	comments, err := s.repo.ListCommentsByRequest(ctx, requestID)
	if err != nil {
		return nil, err
	}

	for _, c := range comments {
		if c.AttachmentKey != nil {
			c.AttachmentURL = s.storage.DownloadURL(ctx, *c.AttachmentKey)
		}
	}

	return comments, nil
}

func (s *CreativeCommentSvc) ListCommentsByAsset(ctx context.Context, assetID int64) ([]*domain.CreativeComment, error) {
	comments, err := s.repo.ListCommentsByAsset(ctx, assetID)
	if err != nil {
		return nil, err
	}

	for _, c := range comments {
		if c.AttachmentKey != nil {
			c.AttachmentURL = s.storage.DownloadURL(ctx, *c.AttachmentKey)
		}
	}

	return comments, nil
}

var _ domain.CreativeCommentService = (*CreativeCommentSvc)(nil)
