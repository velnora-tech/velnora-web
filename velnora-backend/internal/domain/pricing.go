package domain

import (
	"context"
	"time"
)

type Pricing struct {
	ID              int64     `json:"id"`
	Name            string    `json:"name"`
	Category        string    `json:"category"`
	Price           float64   `json:"price"`
	PriceSuffix     string    `json:"price_suffix"`
	Features        []string  `json:"features"`
	Description     string    `json:"description"`
	ServiceType     string    `json:"service_type"`
	DiscountPrice   float64   `json:"discount_price"`
	DiscountType    string    `json:"discount_type"`
	DiscountPercent float64   `json:"discount_percent"`
	Enabled         bool      `json:"enabled"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}

type PricingRepository interface {
	Create(ctx context.Context, s *Pricing) error
	GetByID(ctx context.Context, id int64) (*Pricing, error)
	List(ctx context.Context, enabledOnly bool) ([]*Pricing, error)
	SetEnabled(ctx context.Context, id int64, enabled bool) error
	Update(ctx context.Context, s *Pricing) error
	Delete(ctx context.Context, id int64) error
}

type PricingService interface {
	CreateService(ctx context.Context, name, category string, price float64, priceSuffix string, features []string, description string, serviceType string, discountPrice float64, discountType string, discountPercent float64) (*Pricing, error)
	GetService(ctx context.Context, id int64) (*Pricing, error)
	ListServices(ctx context.Context, enabledOnly bool) ([]*Pricing, error)
	SetEnabled(ctx context.Context, id int64, enabled bool) error
	UpdateService(ctx context.Context, id int64, name, category string, price float64, priceSuffix string, features []string, description string, serviceType string, discountPrice float64, discountType string, discountPercent float64) (*Pricing, error)
	DeleteService(ctx context.Context, id int64) error
}
