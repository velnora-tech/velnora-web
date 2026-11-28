package controller

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/middleware"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

type AssetCtrl struct {
	svc domain.AssetService
}

func NewAssetCtrl(svc domain.AssetService) *AssetCtrl {
	return &AssetCtrl{svc: svc}
}

func (c *AssetCtrl) UploadAsset(w http.ResponseWriter, r *http.Request) {
	projectID, err := strconv.ParseInt(chi.URLParam(r, "projectID"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid project id")
		return
	}
	if err := r.ParseMultipartForm(10 << 20); err != nil { // 10MB max
		respond.BadRequest(w, "file too large or bad request")
		return
	}
	file, handler, err := r.FormFile("file")
	if err != nil {
		respond.BadRequest(w, "no file provided")
		return
	}
	defer file.Close()

	a, err := c.svc.UploadAsset(r.Context(), projectID, handler.Filename, file, nil)
	if err != nil {
		respond.Internal(w, "AssetCtrl.UploadAsset", err)
		return
	}
	respond.Created(w, a)
}

func (c *AssetCtrl) ListAssets(w http.ResponseWriter, r *http.Request) {
	projectID, err := strconv.ParseInt(chi.URLParam(r, "projectID"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid project id")
		return
	}
	assets, err := c.svc.ListAssets(r.Context(), projectID)
	if err != nil {
		respond.Internal(w, "AssetCtrl.ListAssets", err)
		return
	}
	respond.OK(w, assets)
}

func (c *AssetCtrl) ListLibrary(w http.ResponseWriter, r *http.Request) {
	value, _ := middleware.UserIDFromContext(r.Context())
	id, ok := value.(int64)
	if !ok {
		respond.Unauthorized(w, "invalid user session")
		return
	}
	role, _ := middleware.RoleFromContext(r.Context())
	query := r.URL.Query()
	readInt := func(name string, fallback, max int64) (int64, bool) {
		raw := query.Get(name)
		if raw == "" {
			return fallback, true
		}
		n, err := strconv.ParseInt(raw, 10, 64)
		return n, err == nil && n > 0 && (max == 0 || n <= max)
	}
	page, pageOK := readInt("page", 1, 1_000_000)
	limit, limitOK := readInt("limit", 20, 100)
	projectID, projectOK := readInt("project_id", 0, 0)
	parentID, parentOK := readInt("parent_id", 0, 0)
	if !pageOK || !limitOK || !projectOK || !parentOK {
		respond.BadRequest(w, "invalid asset filter or pagination")
		return
	}
	result, err := c.svc.ListLibrary(r.Context(), domain.AssetLibraryFilter{
		UserID: id, Role: role, Page: int(page), Limit: int(limit), ProjectID: projectID, ParentID: parentID,
		Search: strings.TrimSpace(query.Get("search")), Category: query.Get("category"), Status: query.Get("status"),
		SortBy: query.Get("sort_by"), SortOrder: query.Get("sort_order"),
	})
	if err != nil {
		respond.Internal(w, "List asset library", err)
		return
	}
	respond.OK(w, result)
}

func (c *AssetCtrl) UpdateAssetStatus(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid asset id")
		return
	}
	var req struct {
		Status string `json:"status"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid body")
		return
	}
	if req.Status == "approved" {
		if err := c.svc.ApproveAsset(r.Context(), id); err != nil {
			respond.Internal(w, "AssetCtrl.UpdateAssetStatus (approve)", err)
			return
		}
	} else if req.Status == "rejected" {
		if err := c.svc.RejectAsset(r.Context(), id); err != nil {
			respond.Internal(w, "AssetCtrl.UpdateAssetStatus (reject)", err)
			return
		}
	} else {
		respond.BadRequest(w, "invalid status")
		return
	}
	respond.OK(w, map[string]string{"status": "updated"})
}
