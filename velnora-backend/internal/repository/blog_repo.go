package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/velnora/velnora-backend/internal/domain"
)

type BlogRepo struct {
	pool *pgxpool.Pool
}

func NewBlogRepo(pool *pgxpool.Pool) *BlogRepo {
	return &BlogRepo{pool: pool}
}

func (r *BlogRepo) Create(ctx context.Context, p *domain.BlogPost) error {
	return r.pool.QueryRow(ctx, `
		INSERT INTO blog_posts (category, read_time, date, author_name, author_role, author_avatar, title, excerpt, image, badge_style)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
		RETURNING id, created_at, updated_at
	`, p.Category, p.ReadTime, p.Date, p.Author.Name, p.Author.Role, p.Author.Avatar, p.Title, p.Excerpt, p.Image, p.BadgeStyle).Scan(&p.ID, &p.CreatedAt, &p.UpdatedAt)
}

func (r *BlogRepo) GetByID(ctx context.Context, id int64) (*domain.BlogPost, error) {
	p := &domain.BlogPost{}
	err := r.pool.QueryRow(ctx, `
		SELECT id, category, read_time, date, author_name, author_role, author_avatar, title, excerpt, image, badge_style, created_at, updated_at
		FROM blog_posts WHERE id = $1
	`, id).Scan(
		&p.ID, &p.Category, &p.ReadTime, &p.Date,
		&p.Author.Name, &p.Author.Role, &p.Author.Avatar,
		&p.Title, &p.Excerpt, &p.Image, &p.BadgeStyle,
		&p.CreatedAt, &p.UpdatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("get blog post by id: %w", err)
	}
	return p, nil
}

func (r *BlogRepo) List(ctx context.Context) ([]*domain.BlogPost, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, category, read_time, date, author_name, author_role, author_avatar, title, excerpt, image, badge_style, created_at, updated_at
		FROM blog_posts ORDER BY id DESC
	`)
	if err != nil {
		return nil, fmt.Errorf("list blog posts: %w", err)
	}
	defer rows.Close()

	var out []*domain.BlogPost
	for rows.Next() {
		p := &domain.BlogPost{}
		if err := rows.Scan(
			&p.ID, &p.Category, &p.ReadTime, &p.Date,
			&p.Author.Name, &p.Author.Role, &p.Author.Avatar,
			&p.Title, &p.Excerpt, &p.Image, &p.BadgeStyle,
			&p.CreatedAt, &p.UpdatedAt,
		); err != nil {
			return nil, fmt.Errorf("scan blog post: %w", err)
		}
		out = append(out, p)
	}
	return out, nil
}

func (r *BlogRepo) Update(ctx context.Context, p *domain.BlogPost) error {
	return r.pool.QueryRow(ctx, `
		UPDATE blog_posts
		SET category = $1, read_time = $2, date = $3, author_name = $4, author_role = $5, author_avatar = $6, title = $7, excerpt = $8, image = $9, badge_style = $10, updated_at = now()
		WHERE id = $11
		RETURNING updated_at
	`, p.Category, p.ReadTime, p.Date, p.Author.Name, p.Author.Role, p.Author.Avatar, p.Title, p.Excerpt, p.Image, p.BadgeStyle, p.ID).Scan(&p.UpdatedAt)
}

func (r *BlogRepo) Delete(ctx context.Context, id int64) error {
	_, err := r.pool.Exec(ctx, `DELETE FROM blog_posts WHERE id = $1`, id)
	if err != nil {
		return fmt.Errorf("delete blog post: %w", err)
	}
	return nil
}

var _ domain.BlogRepository = (*BlogRepo)(nil)
