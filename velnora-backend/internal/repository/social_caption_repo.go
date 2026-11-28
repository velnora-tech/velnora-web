package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/velnora/velnora-backend/internal/domain"
)

type SocialCaptionRepo struct {
	pool *pgxpool.Pool
}

func NewSocialCaptionRepo(pool *pgxpool.Pool) *SocialCaptionRepo {
	return &SocialCaptionRepo{pool: pool}
}

func (r *SocialCaptionRepo) Create(ctx context.Context, c *domain.SocialCaption) error {
	return r.pool.QueryRow(ctx, `
		INSERT INTO social_captions (
			raw_update,
			instagram_caption, instagram_hashtags,
			linkedin_caption,  linkedin_hashtags,
			facebook_caption,  facebook_hashtags,
			whatsapp_caption,  whatsapp_hashtags,
			created_by
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
		RETURNING id, created_at
	`,
		c.RawUpdate,
		c.Instagram.Caption, c.Instagram.Hashtags,
		c.LinkedIn.Caption, c.LinkedIn.Hashtags,
		c.Facebook.Caption, c.Facebook.Hashtags,
		c.WhatsApp.Caption, c.WhatsApp.Hashtags,
		c.CreatedBy,
	).Scan(&c.ID, &c.CreatedAt)
}

func (r *SocialCaptionRepo) List(ctx context.Context, ownerID *int64, limit, offset int) ([]*domain.SocialCaption, int, error) {
	var total int
	if err := r.pool.QueryRow(ctx, `SELECT COUNT(*) FROM social_captions WHERE ($1::bigint IS NULL OR created_by = $1)`, ownerID).Scan(&total); err != nil {
		return nil, 0, fmt.Errorf("count social captions: %w", err)
	}

	rows, err := r.pool.Query(ctx, `
		SELECT id, raw_update,
		       instagram_caption, instagram_hashtags,
		       linkedin_caption,  linkedin_hashtags,
		       facebook_caption,  facebook_hashtags,
		       whatsapp_caption,  whatsapp_hashtags,
		       created_by, created_at
		FROM social_captions
		WHERE ($1::bigint IS NULL OR created_by = $1)
		ORDER BY created_at DESC, id DESC
		LIMIT $2 OFFSET $3
	`, ownerID, limit, offset)
	if err != nil {
		return nil, 0, fmt.Errorf("list social captions: %w", err)
	}
	defer rows.Close()

	out := make([]*domain.SocialCaption, 0)
	for rows.Next() {
		c := &domain.SocialCaption{}
		if err := rows.Scan(
			&c.ID, &c.RawUpdate,
			&c.Instagram.Caption, &c.Instagram.Hashtags,
			&c.LinkedIn.Caption, &c.LinkedIn.Hashtags,
			&c.Facebook.Caption, &c.Facebook.Hashtags,
			&c.WhatsApp.Caption, &c.WhatsApp.Hashtags,
			&c.CreatedBy, &c.CreatedAt,
		); err != nil {
			return nil, 0, fmt.Errorf("scan social caption: %w", err)
		}
		out = append(out, c)
	}
	return out, total, rows.Err()
}

var _ domain.SocialCaptionRepository = (*SocialCaptionRepo)(nil)
