package domain

import (
	"context"
	"time"
)

type BlogPostAuthor struct {
	Name   string `json:"name"`
	Role   string `json:"role"`
	Avatar string `json:"avatar"`
}

type BlogPost struct {
	ID         int64          `json:"id"`
	Category   string         `json:"category"`
	ReadTime   string         `json:"read_time"`
	Date       string         `json:"date"`
	Author     BlogPostAuthor `json:"author"`
	Title      string         `json:"title"`
	Excerpt    string         `json:"excerpt"`
	Image      string         `json:"image"`
	BadgeStyle string         `json:"badge_style"`
	CreatedAt  time.Time      `json:"created_at"`
	UpdatedAt  time.Time      `json:"updated_at"`
}

type BlogRepository interface {
	Create(ctx context.Context, p *BlogPost) error
	GetByID(ctx context.Context, id int64) (*BlogPost, error)
	List(ctx context.Context) ([]*BlogPost, error)
	Update(ctx context.Context, p *BlogPost) error
	Delete(ctx context.Context, id int64) error
}

type BlogService interface {
	CreatePost(ctx context.Context, category, readTime, date, authorName, authorRole, authorAvatar, title, excerpt, image, badgeStyle string) (*BlogPost, error)
	GetPost(ctx context.Context, id int64) (*BlogPost, error)
	ListPosts(ctx context.Context) ([]*BlogPost, error)
	UpdatePost(ctx context.Context, id int64, category, readTime, date, authorName, authorRole, authorAvatar, title, excerpt, image, badgeStyle string) (*BlogPost, error)
	DeletePost(ctx context.Context, id int64) error
}
