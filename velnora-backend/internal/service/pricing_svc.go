package service

import (
	"context"
	"fmt"
	"time"

	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/cache"
)

type PricingSvc struct {
	repo  domain.PricingRepository
	cache *cache.Cache
}

func NewPricingSvc(repo domain.PricingRepository) *PricingSvc {
	return &PricingSvc{
		repo:  repo,
		cache: cache.GetGlobalCache(),
	}
}

func (s *PricingSvc) CreateService(ctx context.Context, name, category string, price float64, priceSuffix string, features []string, description string, serviceType string, discountPrice float64, discountType string, discountPercent float64) (*domain.Pricing, error) {
	if features == nil {
		features = []string{}
	}
	item := &domain.Pricing{
		Name:            name,
		Category:        category,
		Price:           price,
		PriceSuffix:     priceSuffix,
		Features:        features,
		Description:     description,
		ServiceType:     serviceType,
		DiscountPrice:   discountPrice,
		DiscountType:    discountType,
		DiscountPercent: discountPercent,
	}
	if err := s.repo.Create(ctx, item); err != nil {
		return nil, fmt.Errorf("create service: %w", err)
	}

	return item, nil
}

func (s *PricingSvc) GetService(ctx context.Context, id int64) (*domain.Pricing, error) {
	cacheKey := fmt.Sprintf("velnora:pricing:id:%d", id)
	var cached domain.Pricing
	if s.cache.Get(ctx, cacheKey, &cached) {
		return &cached, nil
	}

	item, err := s.repo.GetByID(ctx, id)
	if err == nil && item != nil {
		s.cache.Set(ctx, cacheKey, item, 10*time.Minute)
	}
	return item, err
}

func (s *PricingSvc) ListServices(ctx context.Context, enabledOnly bool) ([]*domain.Pricing, error) {
	return s.repo.List(ctx, enabledOnly)
}

func (s *PricingSvc) SetEnabled(ctx context.Context, id int64, enabled bool) error {
	if err := s.repo.SetEnabled(ctx, id, enabled); err != nil {
		return err
	}
	s.cache.Delete(ctx, fmt.Sprintf("velnora:pricing:id:%d", id))
	return nil
}

func (s *PricingSvc) UpdateService(ctx context.Context, id int64, name, category string, price float64, priceSuffix string, features []string, description string, serviceType string, discountPrice float64, discountType string, discountPercent float64) (*domain.Pricing, error) {
	if features == nil {
		features = []string{}
	}
	item := &domain.Pricing{
		ID:              id,
		Name:            name,
		Category:        category,
		Price:           price,
		PriceSuffix:     priceSuffix,
		Features:        features,
		Description:     description,
		ServiceType:     serviceType,
		DiscountPrice:   discountPrice,
		DiscountType:    discountType,
		DiscountPercent: discountPercent,
	}
	if err := s.repo.Update(ctx, item); err != nil {
		return nil, fmt.Errorf("update service: %w", err)
	}

	s.cache.Delete(ctx, fmt.Sprintf("velnora:pricing:id:%d", id))
	return s.repo.GetByID(ctx, id)
}

func (s *PricingSvc) DeleteService(ctx context.Context, id int64) error {
	err := s.repo.Delete(ctx, id)
	if err == nil {
		s.cache.Delete(ctx, fmt.Sprintf("velnora:pricing:id:%d", id))
	}
	return err
}

var _ domain.PricingService = (*PricingSvc)(nil)
