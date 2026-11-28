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

func (r *AssetRepo) ListLibrary(ctx context.Context, f domain.AssetLibraryFilter) (domain.AssetLibraryPage, error) {
	page := domain.AssetLibraryPage{Page: f.Page, Limit: f.Limit}
	order := "created_at"
	switch f.SortBy {
	case "title", "category", "version", "status":
		order = f.SortBy
	}
	direction := " DESC"
	if f.SortOrder == "asc" {
		direction = " ASC"
	}
	order += direction + ", id" + direction
	err := r.pool.QueryRow(ctx, `
		WITH eligible AS (
			SELECT a.id, a.project_id, a.filename, a.s3_key, a.uploaded_by, a.status,
				a.created_at::timestamptz AS created_at,
				a.title, COALESCE(a.description, '') AS description, a.category, a.thumbnail_key,
				a.preview_key, a.parent_id, a.version, COALESCE(a.dimensions, '') AS dimensions,
				COALESCE(a.file_size, 0) AS file_size, COALESCE(a.tags, '') AS tags, a.download_count
			FROM assets a JOIN projects p ON p.id = a.project_id
			WHERE ($1 = 'admin' OR ($1 = 'client' AND p.client_id = $2)
				OR ($1 IN ('team','employee') AND p.assigned_to = $2))
			AND ($3::bigint = 0 OR a.project_id = $3)
			AND ($4::bigint = 0 OR a.id = $4 OR a.parent_id = $4)
			AND ($5 = '' OR a.category = $5)
			AND ($6 = '' OR a.status = $6)
			AND ($7 = '' OR strpos(lower(a.title), lower($7)) > 0
				OR strpos(lower(a.filename), lower($7)) > 0
				OR strpos(lower(COALESCE(a.description, '')), lower($7)) > 0
				OR strpos(lower(COALESCE(a.tags, '')), lower($7)) > 0)
		)
		SELECT (SELECT count(*) FROM eligible), COALESCE(
			(SELECT jsonb_agg(to_jsonb(items) ORDER BY `+order+`) FROM (
				SELECT * FROM eligible ORDER BY `+order+` LIMIT $8 OFFSET $9
			) items), '[]'::jsonb)
	`, f.Role, f.UserID, f.ProjectID, f.ParentID, f.Category, f.Status, f.Search, f.Limit, (f.Page-1)*f.Limit).
		Scan(&page.Total, &page.Assets)
	return page, err
}

// UpdateAssetStatus updates the status of an asset.
func (r *AssetRepo) UpdateAssetStatus(ctx context.Context, id int64, status string) error {
	err := workflowExec(ctx, r.pool,
		`UPDATE assets SET status = $1 WHERE id = $2`,
		status, id,
	)
	if err != nil {
		return fmt.Errorf("update asset status: %w", err)
	}
	return nil
}

var _ domain.AssetRepository = (*AssetRepo)(nil)
