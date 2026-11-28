package service

import (
	"context"
	"fmt"

	"github.com/velnora/velnora-backend/internal/domain"
)

type BlogSvc struct {
	repo domain.BlogRepository
}

func NewBlogSvc(repo domain.BlogRepository) *BlogSvc {
	return &BlogSvc{repo: repo}
}

func (s *BlogSvc) CreatePost(ctx context.Context, category, readTime, date, authorName, authorRole, authorAvatar, title, excerpt, image, badgeStyle string) (*domain.BlogPost, error) {
	if badgeStyle == "" {
		badgeStyle = "bg-purple-500/20 text-purple-300 border-purple-400/30"
	}
	item := &domain.BlogPost{
		Category: category,
		ReadTime: readTime,
		Date:     date,
		Author: domain.BlogPostAuthor{
			Name:   authorName,
			Role:   authorRole,
			Avatar: authorAvatar,
		},
		Title:      title,
		Excerpt:    excerpt,
		Image:      image,
		BadgeStyle: badgeStyle,
	}
	if err := s.repo.Create(ctx, item); err != nil {
		return nil, fmt.Errorf("create blog post: %w", err)
	}
	return item, nil
}

func (s *BlogSvc) GetPost(ctx context.Context, id int64) (*domain.BlogPost, error) {
	return s.repo.GetByID(ctx, id)
}

func (s *BlogSvc) ListPosts(ctx context.Context) ([]*domain.BlogPost, error) {
	return s.repo.List(ctx)
}

func (s *BlogSvc) UpdatePost(ctx context.Context, id int64, category, readTime, date, authorName, authorRole, authorAvatar, title, excerpt, image, badgeStyle string) (*domain.BlogPost, error) {
	if badgeStyle == "" {
		badgeStyle = "bg-purple-500/20 text-purple-300 border-purple-400/30"
	}
	item := &domain.BlogPost{
		ID:       id,
		Category: category,
		ReadTime: readTime,
		Date:     date,
		Author: domain.BlogPostAuthor{
			Name:   authorName,
			Role:   authorRole,
			Avatar: authorAvatar,
		},
		Title:      title,
		Excerpt:    excerpt,
		Image:      image,
		BadgeStyle: badgeStyle,
	}
	if err := s.repo.Update(ctx, item); err != nil {
		return nil, fmt.Errorf("update blog post: %w", err)
	}
	return s.repo.GetByID(ctx, id)
}

func (s *BlogSvc) DeletePost(ctx context.Context, id int64) error {
	return s.repo.Delete(ctx, id)
}

var _ domain.BlogService = (*BlogSvc)(nil)
