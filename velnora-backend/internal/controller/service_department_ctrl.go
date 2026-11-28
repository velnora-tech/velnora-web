package controller

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

type departmentStore interface {
	List(context.Context, bool) ([]domain.ServiceDepartment, error)
	Create(context.Context, *domain.ServiceDepartment) error
	Update(context.Context, *domain.ServiceDepartment) error
	SetPublished(context.Context, int64, bool) error
}

type ServiceDepartmentCtrl struct{ store departmentStore }

func NewServiceDepartmentCtrl(store departmentStore) *ServiceDepartmentCtrl {
	return &ServiceDepartmentCtrl{store: store}
}

func (c *ServiceDepartmentCtrl) list(w http.ResponseWriter, r *http.Request, publishedOnly bool) {
	items, err := c.store.List(r.Context(), publishedOnly)
	if err != nil {
		respond.Internal(w, "List service departments", err)
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	respond.OK(w, items)
}

func (c *ServiceDepartmentCtrl) ListPublic(w http.ResponseWriter, r *http.Request) {
	c.list(w, r, true)
}

func (c *ServiceDepartmentCtrl) ListAdmin(w http.ResponseWriter, r *http.Request) {
	c.list(w, r, false)
}

func (c *ServiceDepartmentCtrl) SetPublished(w http.ResponseWriter, r *http.Request) {
	setCatalogAvailability(w, r, c.store.SetPublished)
}

func setCatalogAvailability(w http.ResponseWriter, r *http.Request, update func(context.Context, int64, bool) error) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil || id < 1 {
		respond.BadRequest(w, "Invalid service ID")
		return
	}
	var req struct {
		Enabled *bool `json:"enabled"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&req); err != nil || req.Enabled == nil {
		respond.BadRequest(w, "Provide an enabled status")
		return
	}
	err = update(r.Context(), id, *req.Enabled)
	if errors.Is(err, pgx.ErrNoRows) {
		respond.NotFound(w, "Service not found")
		return
	}
	if err != nil {
		respond.Internal(w, "Update service availability", err)
		return
	}
	respond.OK(w, req)
}

func (c *ServiceDepartmentCtrl) Save(w http.ResponseWriter, r *http.Request) {
	d := domain.ServiceDepartment{Published: true, Icon: "other"}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 32<<10)).Decode(&d); err != nil {
		respond.BadRequest(w, "Invalid department details")
		return
	}
	d.Name = strings.TrimSpace(d.Name)
	d.Scope = strings.TrimSpace(d.Scope)
	d.Fulfillment = strings.TrimSpace(d.Fulfillment)
	if d.Name == "" || d.Scope == "" || d.SortOrder < 0 {
		respond.BadRequest(w, "Enter a department name, description and valid display order")
		return
	}
	switch d.Pillar {
	case "CREATE", "MARKET", "GROW":
	default:
		respond.BadRequest(w, "Choose Create, Market or Grow")
		return
	}
	switch d.Icon {
	case "branding", "web", "content", "social", "performance", "seo", "email", "growth", "other":
	default:
		respond.BadRequest(w, "Choose a supported department icon")
		return
	}
	deliverables := make([]string, 0, len(d.Deliverables))
	for _, item := range d.Deliverables {
		if item = strings.TrimSpace(item); item != "" {
			deliverables = append(deliverables, item)
		}
	}
	d.Deliverables = deliverables

	if r.Method == http.MethodPost {
		if err := c.store.Create(r.Context(), &d); err != nil {
			respond.Internal(w, "Create service department", err)
			return
		}
		respond.Created(w, d)
		return
	}

	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil || id < 1 {
		respond.BadRequest(w, "Invalid department ID")
		return
	}
	d.ID = id
	err = c.store.Update(r.Context(), &d)
	if errors.Is(err, pgx.ErrNoRows) {
		respond.NotFound(w, "Department not found")
		return
	}
	if err != nil {
		respond.Internal(w, "Update service department", err)
		return
	}
	respond.OK(w, d)
}
