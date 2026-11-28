package repository

import (
	"context"
	"encoding/json"

	"github.com/jackc/pgx/v5/pgxpool"
)

type PortfolioRepo struct{ db *pgxpool.Pool }

func NewPortfolioRepo(db *pgxpool.Pool) *PortfolioRepo { return &PortfolioRepo{db: db} }

const portfolioResponse = `data || jsonb_build_object('id', id::text, 'createdAt', created_at, 'sample', sample, 'published', published)`

func (p *PortfolioRepo) List(ctx context.Context, public bool) ([]json.RawMessage, error) {
	rows, err := p.db.Query(ctx, "SELECT "+portfolioResponse+" FROM case_studies WHERE NOT $1 OR (published AND NOT sample) ORDER BY sample, id DESC", public)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := []json.RawMessage{}
	for rows.Next() {
		var item json.RawMessage
		if err := rows.Scan(&item); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (p *PortfolioRepo) Create(ctx context.Context, data json.RawMessage) (json.RawMessage, error) {
	var item json.RawMessage
	err := p.db.QueryRow(ctx, "INSERT INTO case_studies (data, published) VALUES ($1, COALESCE(($1::jsonb->>'published')::boolean, false)) RETURNING "+portfolioResponse, data).Scan(&item)
	return item, err
}

func (p *PortfolioRepo) Update(ctx context.Context, id int64, data json.RawMessage) (json.RawMessage, error) {
	var item json.RawMessage
	err := p.db.QueryRow(ctx, "UPDATE case_studies SET data = $2, published = NOT sample AND ($2::jsonb->>'published')::boolean WHERE id = $1 RETURNING "+portfolioResponse, id, data).Scan(&item)
	return item, err
}

func (p *PortfolioRepo) Delete(ctx context.Context, id int64) (bool, error) {
	tag, err := p.db.Exec(ctx, "DELETE FROM case_studies WHERE id = $1", id)
	return tag.RowsAffected() > 0, err
}
