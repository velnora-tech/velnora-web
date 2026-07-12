package asset

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
)

// Repository handles asset database operations.
type Repository struct {
	pool *pgxpool.Pool
}

// NewRepository creates a new asset repository.
func NewRepository(pool *pgxpool.Pool) *Repository {
	return &Repository{pool: pool}
}

// CreateAsset inserts a new asset and returns it with id and created_at.
func (r *Repository) CreateAsset(ctx context.Context, a *Asset) error {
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
func (r *Repository) GetAsset(ctx context.Context, id int64) (*Asset, error) {
	a := &Asset{}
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
func (r *Repository) ListAssetsByProject(ctx context.Context, projectID int64) ([]*Asset, error) {
	rows, err := r.pool.Query(ctx,
		`SELECT id, project_id, filename, s3_key, uploaded_by, status, created_at
		 FROM assets WHERE project_id = $1 ORDER BY created_at DESC`,
		projectID,
	)
	if err != nil {
		return nil, fmt.Errorf("query assets: %w", err)
	}
	defer rows.Close()
	var assets []*Asset
	for rows.Next() {
		a := &Asset{}
		if err := rows.Scan(&a.ID, &a.ProjectID, &a.Filename, &a.S3Key, &a.UploadedBy, &a.Status, &a.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan asset: %w", err)
		}
		assets = append(assets, a)
	}
	return assets, nil
}

// UpdateAssetStatus updates the status of an asset.
func (r *Repository) UpdateAssetStatus(ctx context.Context, id int64, status string) error {
	_, err := r.pool.Exec(ctx,
		`UPDATE assets SET status = $1 WHERE id = $2`,
		status, id,
	)
	if err != nil {
		return fmt.Errorf("update asset status: %w", err)
	}
	return nil
}

