package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/velnora/velnora-backend/internal/domain"
)

type PricingRepo struct {
	pool *pgxpool.Pool
}

func NewPricingRepo(pool *pgxpool.Pool) *PricingRepo {
	return &PricingRepo{pool: pool}
}

func (r *PricingRepo) Create(ctx context.Context, s *domain.Pricing) error {
	return r.pool.QueryRow(ctx, `
		INSERT INTO services (name, category, price, price_suffix, features, description, service_type, discount_price, discount_type, discount_percent)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
		RETURNING id, created_at, updated_at, enabled
	`, s.Name, s.Category, s.Price, s.PriceSuffix, s.Features, s.Description, s.ServiceType, s.DiscountPrice, s.DiscountType, s.DiscountPercent).Scan(&s.ID, &s.CreatedAt, &s.UpdatedAt, &s.Enabled)
}

func (r *PricingRepo) GetByID(ctx context.Context, id int64) (*domain.Pricing, error) {
	s := &domain.Pricing{}
	err := r.pool.QueryRow(ctx, `
		SELECT id, name, category, price, price_suffix, features, COALESCE(description, ''), service_type, discount_price, discount_type, discount_percent, created_at, updated_at, enabled
		FROM services WHERE id = $1
	`, id).Scan(&s.ID, &s.Name, &s.Category, &s.Price, &s.PriceSuffix, &s.Features, &s.Description, &s.ServiceType, &s.DiscountPrice, &s.DiscountType, &s.DiscountPercent, &s.CreatedAt, &s.UpdatedAt, &s.Enabled)
	if err != nil {
		return nil, fmt.Errorf("get pricing by id: %w", err)
	}
	return s, nil
}

func (r *PricingRepo) List(ctx context.Context, enabledOnly bool) ([]*domain.Pricing, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, name, category, price, price_suffix, features, COALESCE(description, ''), service_type, discount_price, discount_type, discount_percent, created_at, updated_at, enabled
		FROM services WHERE NOT $1 OR enabled ORDER BY category DESC, price ASC, id ASC
	`, enabledOnly)
	if err != nil {
		return nil, fmt.Errorf("list pricing items: %w", err)
	}
	defer rows.Close()

	out := make([]*domain.Pricing, 0)
	for rows.Next() {
		s := &domain.Pricing{}
		if err := rows.Scan(&s.ID, &s.Name, &s.Category, &s.Price, &s.PriceSuffix, &s.Features, &s.Description, &s.ServiceType, &s.DiscountPrice, &s.DiscountType, &s.DiscountPercent, &s.CreatedAt, &s.UpdatedAt, &s.Enabled); err != nil {
			return nil, fmt.Errorf("scan pricing item: %w", err)
		}
		out = append(out, s)
	}
	return out, rows.Err()
}

func (r *PricingRepo) Update(ctx context.Context, s *domain.Pricing) error {
	return r.pool.QueryRow(ctx, `
		UPDATE services
		SET name = $1, category = $2, price = $3, price_suffix = $4, features = $5, description = $6, service_type = $7, discount_price = $8, discount_type = $9, discount_percent = $10, updated_at = now()
		WHERE id = $11
		RETURNING updated_at
	`, s.Name, s.Category, s.Price, s.PriceSuffix, s.Features, s.Description, s.ServiceType, s.DiscountPrice, s.DiscountType, s.DiscountPercent, s.ID).Scan(&s.UpdatedAt)
}

func (r *PricingRepo) SetEnabled(ctx context.Context, id int64, enabled bool) error {
	return r.pool.QueryRow(ctx, `UPDATE services SET enabled = $2, updated_at = now() WHERE id = $1 RETURNING id`, id, enabled).Scan(&id)
}

func (r *PricingRepo) Delete(ctx context.Context, id int64) error {
	_, err := r.pool.Exec(ctx, `DELETE FROM services WHERE id = $1`, id)
	if err != nil {
		return fmt.Errorf("delete pricing item: %w", err)
	}
	return nil
}

var _ domain.PricingRepository = (*PricingRepo)(nil)
