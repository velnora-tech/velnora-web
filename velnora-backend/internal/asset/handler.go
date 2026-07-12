package asset

import (
	"encoding/json"
	"log"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
)

// RegisterRoutes registers asset-related routes.
func RegisterRoutes(r chi.Router, svc *Service) {
	r.Post("/projects/{projectID}/assets", uploadAssetHandler(svc))
	r.Get("/projects/{projectID}/assets", listAssetsHandler(svc))
	r.Patch("/assets/{id}/status", updateAssetStatusHandler(svc))
}

func uploadAssetHandler(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		projectIDStr := chi.URLParam(r, "projectID")
		projectID, err := strconv.ParseInt(projectIDStr, 10, 64)
		if err != nil {
			log.Printf("uploadAssetHandler: invalid project ID: %v", err)
			http.Error(w, "bad project id", http.StatusBadRequest)
			return
		}
		if err := r.ParseMultipartForm(10 << 20); err != nil { // 10MB max
			log.Printf("uploadAssetHandler: ParseMultipartForm failed: %v", err)
			http.Error(w, "bad request", http.StatusBadRequest)
			return
		}
		file, handler, err := r.FormFile("file")
		if err != nil {
			log.Printf("uploadAssetHandler: FormFile failed: %v", err)
			http.Error(w, "no file provided", http.StatusBadRequest)
			return
		}
		defer file.Close()
		
		a, err := svc.UploadAsset(r.Context(), projectID, handler.Filename, file, nil)
		if err != nil {
			log.Printf("uploadAssetHandler: service call failed: %v", err)
			http.Error(w, "upload failed", http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusCreated)
		_ = json.NewEncoder(w).Encode(a)
	}
}

// @Summary      Upload an asset to a project
// @Description  Upload a file to project with pending approval status
// @Tags         Assets
// @Accept       multipart/form-data
// @Produce      json
// @Param        projectID path integer true "Project ID"
// @Param        file formData file true "File to upload"
// @Success      201 {object} object "Asset created"
// @Failure      400 {string} string "Bad request"
// @Failure      500 {string} string "Server error"
// @Router       /projects/{projectID}/assets [post]
func listAssetsHandler(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		projectIDStr := chi.URLParam(r, "projectID")
		projectID, err := strconv.ParseInt(projectIDStr, 10, 64)
		if err != nil {
			log.Printf("listAssetsHandler: invalid project ID: %v", err)
			http.Error(w, "bad project id", http.StatusBadRequest)
			return
		}
		assets, err := svc.ListAssets(r.Context(), projectID)
		if err != nil {
			log.Printf("listAssetsHandler: service call failed: %v", err)
			http.Error(w, "server error", http.StatusInternalServerError)
			return
		}
		_ = json.NewEncoder(w).Encode(assets)
	}
}

func updateAssetStatusHandler(svc *Service) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		idStr := chi.URLParam(r, "id")
		id, err := strconv.ParseInt(idStr, 10, 64)
		if err != nil {
			log.Printf("updateAssetStatusHandler: invalid asset ID: %v", err)
			http.Error(w, "bad id", http.StatusBadRequest)
			return
		}
		var req struct{ Status string }
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			log.Printf("updateAssetStatusHandler: JSON decode failed: %v", err)
			http.Error(w, "bad request", http.StatusBadRequest)
			return
		}
		if req.Status == "approved" {
			if err := svc.ApproveAsset(r.Context(), id); err != nil {
				log.Printf("updateAssetStatusHandler (approve): service call failed: %v", err)
				http.Error(w, "server error", http.StatusInternalServerError)
				return
			}
		} else if req.Status == "rejected" {
			if err := svc.RejectAsset(r.Context(), id); err != nil {
				log.Printf("updateAssetStatusHandler (reject): service call failed: %v", err)
				http.Error(w, "server error", http.StatusInternalServerError)
				return
			}
		} else {
			log.Printf("updateAssetStatusHandler: invalid status received: %s", req.Status)
			http.Error(w, "invalid status", http.StatusBadRequest)
			return
		}
		w.WriteHeader(http.StatusOK)
	}
}

