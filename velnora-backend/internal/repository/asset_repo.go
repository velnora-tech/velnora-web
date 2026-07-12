package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/velnora/velnora-backend/internal/domain"
)

// AssetRepo implements domain.AssetRepository using PostgreSQL.
type AssetRepo struct {
	pool *pgxpool.Pool
}

// NewAssetRepo creates a new asset repository.
func NewAssetRepo(pool *pgxpool.Pool) *AssetRepo {
	return &AssetRepo{pool: pool}
}

// CreateAsset inserts a new asset and returns it with id and created_at.
func (r *AssetRepo) CreateAsset(ctx context.Context, a *domain.Asset) error {
	err := r.pool.QueryRow(ctx,
		`INSERT INTO assets (project_id, filename, s3_key, uploaded_by, status)
		 VALUES ($1, $2, $3, $4, $5)
		 RETURNING id, created_at`,
		a.ProjectID, a.Filename, a.S3Key, a.UploadedBy, a.Status,
	).Scan(&a.ID, &a.CreatedAt)
	if err != nil {
		return fmt.Errorf("insert asset: %w", err)
	}
	return nil
}

// GetAsset retrieves an asset by id.
func (r *AssetRepo) GetAsset(ctx context.Context, id int64) (*domain.Asset, error) {
	a := &domain.Asset{}
	err := r.pool.QueryRow(ctx,
		`SELECT id, project_id, filename, s3_key, uploaded_by, status, created_at
		 FROM assets WHERE id = $1`,
		id,
	).Scan(&a.ID, &a.ProjectID, &a.Filename, &a.S3Key, &a.UploadedBy, &a.Status, &a.CreatedAt)
	if err != nil {
		return nil, fmt.Errorf("select asset: %w", err)
	}
	return a, nil
}

// ListAssetsByProject retrieves all assets for a project.
func (r *AssetRepo) ListAssetsByProject(ctx context.Context, projectID int64) ([]*domain.Asset, error) {
	rows, err := r.pool.Query(ctx,
		`SELECT id, project_id, filename, s3_key, uploaded_by, status, created_at
		 FROM assets WHERE project_id = $1 ORDER BY created_at DESC`,
		projectID,
	)
	if err != nil {
		return nil, fmt.Errorf("query assets: %w", err)
	}
	defer rows.Close()
	var assets []*domain.Asset
	for rows.Next() {
		a := &domain.Asset{}
		if err := rows.Scan(&a.ID, &a.ProjectID, &a.Filename, &a.S3Key, &a.UploadedBy, &a.Status, &a.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan asset: %w", err)
		}
		assets = append(assets, a)
	}
	return assets, nil
}

// UpdateAssetStatus updates the status of an asset.
func (r *AssetRepo) UpdateAssetStatus(ctx context.Context, id int64, status string) error {
	_, err := r.pool.Exec(ctx,
		`UPDATE assets SET status = $1 WHERE id = $2`,
		status, id,
	)
	if err != nil {
		return fmt.Errorf("update asset status: %w", err)
	}
	return nil
}

var _ domain.AssetRepository = (*AssetRepo)(nil)
