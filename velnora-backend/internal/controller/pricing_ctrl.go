package controller

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

type PricingCtrl struct {
	svc domain.PricingService
}

func NewPricingCtrl(svc domain.PricingService) *PricingCtrl {
	return &PricingCtrl{svc: svc}
}

func (c *PricingCtrl) ListServices(w http.ResponseWriter, r *http.Request) {
	c.list(w, r, true)
}

func (c *PricingCtrl) ListAdmin(w http.ResponseWriter, r *http.Request) {
	c.list(w, r, false)
}

func (c *PricingCtrl) list(w http.ResponseWriter, r *http.Request, enabledOnly bool) {
	services, err := c.svc.ListServices(r.Context(), enabledOnly)
	if err != nil {
		respond.Internal(w, "PricingCtrl.ListServices", err)
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	respond.OK(w, services)
}

func (c *PricingCtrl) SetEnabled(w http.ResponseWriter, r *http.Request) {
	setCatalogAvailability(w, r, c.svc.SetEnabled)
}

func (c *PricingCtrl) CreateService(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Name            string   `json:"name"`
		Category        string   `json:"category"`
		Price           float64  `json:"price"`
		PriceSuffix     string   `json:"price_suffix"`
		Features        []string `json:"features"`
		Description     string   `json:"description"`
		ServiceType     string   `json:"service_type"`
		DiscountPrice   float64  `json:"discount_price"`
		DiscountType    string   `json:"discount_type"`
		DiscountPercent float64  `json:"discount_percent"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid request body")
		return
	}
	if req.Name == "" || req.Category == "" {
		respond.BadRequest(w, "name and category are required")
		return
	}
	if req.Category != "single" && req.Category != "monthly" {
		respond.BadRequest(w, "category must be 'single' or 'monthly'")
		return
	}
	if req.ServiceType == "" {
		req.ServiceType = "other"
	}
	if req.DiscountType == "" {
		req.DiscountType = "flat"
	}

	item, err := c.svc.CreateService(r.Context(), req.Name, req.Category, req.Price, req.PriceSuffix, req.Features, req.Description, req.ServiceType, req.DiscountPrice, req.DiscountType, req.DiscountPercent)
	if err != nil {
		respond.Internal(w, "PricingCtrl.CreateService", err)
		return
	}
	respond.Created(w, item)
}

func (c *PricingCtrl) UpdateService(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid service id")
		return
	}

	var req struct {
		Name            string   `json:"name"`
		Category        string   `json:"category"`
		Price           float64  `json:"price"`
		PriceSuffix     string   `json:"price_suffix"`
		Features        []string `json:"features"`
		Description     string   `json:"description"`
		ServiceType     string   `json:"service_type"`
		DiscountPrice   float64  `json:"discount_price"`
		DiscountType    string   `json:"discount_type"`
		DiscountPercent float64  `json:"discount_percent"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid request body")
		return
	}
	if req.Name == "" || req.Category == "" {
		respond.BadRequest(w, "name and category are required")
		return
	}
	if req.Category != "single" && req.Category != "monthly" {
		respond.BadRequest(w, "category must be 'single' or 'monthly'")
		return
	}
	if req.ServiceType == "" {
		req.ServiceType = "other"
	}
	if req.DiscountType == "" {
		req.DiscountType = "flat"
	}

	item, err := c.svc.UpdateService(r.Context(), id, req.Name, req.Category, req.Price, req.PriceSuffix, req.Features, req.Description, req.ServiceType, req.DiscountPrice, req.DiscountType, req.DiscountPercent)
	if err != nil {
		respond.Internal(w, "PricingCtrl.UpdateService", err)
		return
	}
	respond.OK(w, item)
}

func (c *PricingCtrl) DeleteService(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid service id")
		return
	}

	if err := c.svc.DeleteService(r.Context(), id); err != nil {
		respond.Internal(w, "PricingCtrl.DeleteService", err)
		return
	}
	respond.OK(w, map[string]string{"status": "deleted"})
}
