package controller

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/velnora/velnora-backend/internal/domain"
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
