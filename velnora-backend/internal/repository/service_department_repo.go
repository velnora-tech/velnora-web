package repository

import (
	"context"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/velnora/velnora-backend/internal/domain"
)

type ServiceDepartmentRepo struct{ pool *pgxpool.Pool }

func NewServiceDepartmentRepo(pool *pgxpool.Pool) *ServiceDepartmentRepo {
	return &ServiceDepartmentRepo{pool: pool}
}

func (r *ServiceDepartmentRepo) List(ctx context.Context, publishedOnly bool) ([]domain.ServiceDepartment, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, name, pillar, scope, deliverables, fulfillment, icon, sort_order, published
		FROM service_departments
		WHERE NOT $1 OR published
		ORDER BY sort_order, id
	`, publishedOnly)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[domain.ServiceDepartment])
}

func (r *ServiceDepartmentRepo) Create(ctx context.Context, d *domain.ServiceDepartment) error {
	return r.pool.QueryRow(ctx, `
		INSERT INTO service_departments (name, pillar, scope, deliverables, fulfillment, icon, sort_order, published)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		RETURNING id
	`, d.Name, d.Pillar, d.Scope, d.Deliverables, d.Fulfillment, d.Icon, d.SortOrder, d.Published).Scan(&d.ID)
}

func (r *ServiceDepartmentRepo) Update(ctx context.Context, d *domain.ServiceDepartment) error {
	return r.pool.QueryRow(ctx, `
		UPDATE service_departments
		SET name=$1, pillar=$2, scope=$3, deliverables=$4, fulfillment=$5, icon=$6, sort_order=$7, published=$8
		WHERE id=$9 RETURNING id
	`, d.Name, d.Pillar, d.Scope, d.Deliverables, d.Fulfillment, d.Icon, d.SortOrder, d.Published, d.ID).Scan(&d.ID)
}

func (r *ServiceDepartmentRepo) SetPublished(ctx context.Context, id int64, published bool) error {
	return r.pool.QueryRow(ctx, `UPDATE service_departments SET published = $2 WHERE id = $1 RETURNING id`, id, published).Scan(&id)
}
