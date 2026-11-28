package service

import (
	"context"

	"github.com/velnora/velnora-backend/internal/domain"
)

type SocialCaptionSvc struct {
	repo domain.SocialCaptionRepository
}

func NewSocialCaptionSvc(repo domain.SocialCaptionRepository) *SocialCaptionSvc {
	return &SocialCaptionSvc{repo: repo}
}

func (s *SocialCaptionSvc) Save(ctx context.Context, c *domain.SocialCaption) error {
	return s.repo.Create(ctx, c)
}

func (s *SocialCaptionSvc) List(ctx context.Context, ownerID *int64, limit, offset int) ([]*domain.SocialCaption, int, error) {
	return s.repo.List(ctx, ownerID, limit, offset)
}

var _ domain.SocialCaptionService = (*SocialCaptionSvc)(nil)
