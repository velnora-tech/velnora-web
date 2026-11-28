package controller

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/url"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

type portfolioStore interface {
	List(context.Context, bool) ([]json.RawMessage, error)
	Create(context.Context, json.RawMessage) (json.RawMessage, error)
	Update(context.Context, int64, json.RawMessage) (json.RawMessage, error)
	Delete(context.Context, int64) (bool, error)
}

type PortfolioCtrl struct{ store portfolioStore }

func NewPortfolioCtrl(store portfolioStore) *PortfolioCtrl { return &PortfolioCtrl{store: store} }

type caseStudyInput struct {
	Published    bool     `json:"published"`
	Client       string   `json:"client"`
	Industry     string   `json:"industry"`
	Category     string   `json:"cat"`
	Result       string   `json:"result"`
	Metric       string   `json:"metric"`
	BeforeAfter  string   `json:"beforeAfter"`
	Description  string   `json:"desc"`
	Deliverables []string `json:"deliverables"`
	CoverImage   string   `json:"coverImage"`
	CoverAlt     string   `json:"coverAlt"`
	BarPercent   string   `json:"barPercent"`
	ModalDetails struct {
		Problem  string `json:"problem"`
		Solution string `json:"solution"`
		Outcome  string `json:"outcome"`
	} `json:"modalDetails"`
}

func readCaseStudy(w http.ResponseWriter, r *http.Request) (json.RawMessage, bool) {
	var study caseStudyInput
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 64<<10)).Decode(&study); err != nil {
		respond.BadRequest(w, "Invalid case study")
		return nil, false
	}
	study.Client = strings.TrimSpace(study.Client)
	study.CoverImage = strings.TrimSpace(study.CoverImage)
	if study.Client == "" {
		respond.BadRequest(w, "Client name is required")
		return nil, false
	}
	if study.CoverImage != "" {
		cover, err := url.Parse(study.CoverImage)
		if err != nil || !(cover.Scheme == "https" && cover.Hostname() != "" ||
			cover.Host == "" && cover.Scheme == "" && strings.HasPrefix(cover.Path, "/") &&
				!strings.HasPrefix(cover.Path, "//") && !strings.Contains(cover.Path, "\\")) {
			respond.BadRequest(w, "Use an HTTPS or site-relative cover image URL")
			return nil, false
		}
	}
	if study.Deliverables == nil {
		study.Deliverables = []string{}
	}
	data, err := json.Marshal(study)
	if err != nil {
		respond.Internal(w, "Encode case study", err)
		return nil, false
	}
	return data, true
}

func (c *PortfolioCtrl) List(w http.ResponseWriter, r *http.Request) {
	c.list(w, r, true)
}

func (c *PortfolioCtrl) ListAdmin(w http.ResponseWriter, r *http.Request) {
	c.list(w, r, false)
}

func (c *PortfolioCtrl) list(w http.ResponseWriter, r *http.Request, public bool) {
	items, err := c.store.List(r.Context(), public)
	if err != nil {
		respond.Internal(w, "List case studies", err)
		return
	}
	respond.OK(w, items)
}

func (c *PortfolioCtrl) Create(w http.ResponseWriter, r *http.Request) {
	data, ok := readCaseStudy(w, r)
	if !ok {
		return
	}
	item, err := c.store.Create(r.Context(), data)
	if err != nil {
		respond.Internal(w, "Create case study", err)
		return
	}
	respond.Created(w, item)
}

func (c *PortfolioCtrl) Update(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil || id < 1 {
		respond.BadRequest(w, "Invalid case study ID")
		return
	}
	data, ok := readCaseStudy(w, r)
	if !ok {
		return
	}
	item, err := c.store.Update(r.Context(), id, data)
	if errors.Is(err, pgx.ErrNoRows) {
		respond.NotFound(w, "Case study not found")
		return
	}
	if err != nil {
		respond.Internal(w, "Update case study", err)
		return
	}
	respond.OK(w, item)
}

func (c *PortfolioCtrl) Delete(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil || id < 1 {
		respond.BadRequest(w, "Invalid case study ID")
		return
	}
	deleted, err := c.store.Delete(r.Context(), id)
	if err != nil {
		respond.Internal(w, "Delete case study", err)
		return
	}
	if !deleted {
		respond.NotFound(w, "Case study not found")
		return
	}
	respond.OK(w, map[string]bool{"success": true})
}
