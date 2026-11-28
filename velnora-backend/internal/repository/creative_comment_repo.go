package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/velnora/velnora-backend/internal/domain"
)

type CreativeCommentRepo struct {
	pool *pgxpool.Pool
}

func NewCreativeCommentRepo(pool *pgxpool.Pool) *CreativeCommentRepo {
	return &CreativeCommentRepo{pool: pool}
}

func (r *CreativeCommentRepo) CreateComment(ctx context.Context, c *domain.CreativeComment) error {
	var key, name *string
	if c.AttachmentKey != nil && *c.AttachmentKey != "" {
		key = c.AttachmentKey
	}
	if c.AttachmentName != nil && *c.AttachmentName != "" {
		name = c.AttachmentName
	}

	err := r.pool.QueryRow(ctx, `
		WITH ins AS (
			INSERT INTO creative_comments (creative_request_id, asset_id, sender_id, message, attachment_key, attachment_name)
			VALUES ($1, $2, $3, $4, $5, $6)
			RETURNING id, created_at, sender_id
		)
		SELECT ins.id, ins.created_at, COALESCE(u.name, 'Unknown'), COALESCE(u.role, 'client')
		FROM ins
		LEFT JOIN users u ON ins.sender_id = u.id
	`, c.CreativeRequestID, c.AssetID, c.SenderID, c.Message, key, name).Scan(&c.ID, &c.CreatedAt, &c.SenderName, &c.SenderRole)
	if err != nil {
		return fmt.Errorf("insert creative comment: %w", err)
	}
	return nil
}

func (r *CreativeCommentRepo) ListCommentsByRequest(ctx context.Context, requestID int64) ([]*domain.CreativeComment, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT c.id, c.creative_request_id, c.asset_id, c.sender_id, c.message, c.attachment_key, c.attachment_name, c.created_at,
		       COALESCE(u.name, 'Unknown'), COALESCE(u.role, 'client')
		FROM creative_comments c
		LEFT JOIN users u ON c.sender_id = u.id
		WHERE c.creative_request_id = $1
		ORDER BY c.created_at ASC
	`, requestID)
	if err != nil {
		return nil, fmt.Errorf("list creative comments for request: %w", err)
	}
	defer rows.Close()

	var comments []*domain.CreativeComment
	for rows.Next() {
		c := &domain.CreativeComment{}
		if err := rows.Scan(&c.ID, &c.CreativeRequestID, &c.AssetID, &c.SenderID, &c.Message, &c.AttachmentKey, &c.AttachmentName, &c.CreatedAt, &c.SenderName, &c.SenderRole); err != nil {
			return nil, err
		}
		comments = append(comments, c)
	}
	return comments, nil
}

func (r *CreativeCommentRepo) ListCommentsByAsset(ctx context.Context, assetID int64) ([]*domain.CreativeComment, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT c.id, c.creative_request_id, c.asset_id, c.sender_id, c.message, c.attachment_key, c.attachment_name, c.created_at,
		       COALESCE(u.name, 'Unknown'), COALESCE(u.role, 'client')
		FROM creative_comments c
		LEFT JOIN users u ON c.sender_id = u.id
		WHERE c.asset_id = $1
		ORDER BY c.created_at ASC
	`, assetID)
	if err != nil {
		return nil, fmt.Errorf("list creative comments for asset: %w", err)
	}
	defer rows.Close()

	var comments []*domain.CreativeComment
	for rows.Next() {
		c := &domain.CreativeComment{}
		if err := rows.Scan(&c.ID, &c.CreativeRequestID, &c.AssetID, &c.SenderID, &c.Message, &c.AttachmentKey, &c.AttachmentName, &c.CreatedAt, &c.SenderName, &c.SenderRole); err != nil {
			return nil, err
		}
		comments = append(comments, c)
	}
	return comments, nil
}

var _ domain.CreativeCommentRepository = (*CreativeCommentRepo)(nil)
