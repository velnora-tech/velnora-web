package controller

import (
	"net/http"
	"strconv"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/middleware"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

func authenticatedUserID(r *http.Request) (int64, bool) {
	idVal, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		return 0, false
	}
	switch v := idVal.(type) {
	case int64:
		return v, true
	case string:
		id, err := strconv.ParseInt(v, 10, 64)
		return id, err == nil
	case float64:
		return int64(v), true
	case int:
		return int64(v), true
	}
	return 0, false
}

// FileCtrl handles HTTP REST endpoints for S3 operations and file management.
type FileCtrl struct {
	svc domain.FileService
}

// NewFileCtrl creates a new FileCtrl.
func NewFileCtrl(svc domain.FileService) *FileCtrl {
	return &FileCtrl{svc: svc}
}

// Upload handles multipart file upload validation and tracking.
func (c *FileCtrl) Upload(w http.ResponseWriter, r *http.Request) {
	// Limit parsing up to 50MB
	if err := r.ParseMultipartForm(50 << 20); err != nil {
		respond.BadRequest(w, "file too large or bad request")
		return
	}

	file, handler, err := r.FormFile("file")
	if err != nil {
		respond.BadRequest(w, "file parameter 'file' is required")
		return
	}
	defer file.Close()

	folderPath := r.FormValue("folder_path")
	if folderPath == "" {
		folderPath = "documents" // Default folder path
	}

	var uploadedBy *int64
	if uid, ok := authenticatedUserID(r); ok {
		uploadedBy = &uid
	}

	input := &domain.UploadFileInput{
		Reader:      file,
		Filename:    handler.Filename,
		Size:        handler.Size,
		ContentType: handler.Header.Get("Content-Type"),
		FolderPath:  folderPath,
		UploadedBy:  uploadedBy,
	}

	f, err := c.svc.Upload(r.Context(), input)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, err.Error())
		return
	}

	respond.Created(w, f)
}

// UploadMultiple handles uploading a list of files in a single request.
func (c *FileCtrl) UploadMultiple(w http.ResponseWriter, r *http.Request) {
	// Limit total parsing up to 100MB
	if err := r.ParseMultipartForm(100 << 20); err != nil {
		respond.BadRequest(w, "files too large or bad request")
		return
	}

	form := r.MultipartForm
	files, ok := form.File["files"]
	if !ok || len(files) == 0 {
		respond.BadRequest(w, "files parameter 'files' is required and must contain at least one file")
		return
	}

	folderPath := r.FormValue("folder_path")
	if folderPath == "" {
		folderPath = "documents"
	}

	var uploadedBy *int64
	if uid, ok := authenticatedUserID(r); ok {
		uploadedBy = &uid
	}

	inputs := make([]*domain.UploadFileInput, 0, len(files))
	for _, handler := range files {
		f, err := handler.Open()
		if err != nil {
			respond.BadRequest(w, "failed to open uploaded file: "+handler.Filename)
			return
		}
		defer f.Close()

		inputs = append(inputs, &domain.UploadFileInput{
			Reader:      f,
			Filename:    handler.Filename,
			Size:        handler.Size,
			ContentType: handler.Header.Get("Content-Type"),
			FolderPath:  folderPath,
			UploadedBy:  uploadedBy,
		})
	}

	uploadedFiles, err := c.svc.UploadMultiple(r.Context(), inputs)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, err.Error())
		return
	}

	respond.Created(w, uploadedFiles)
}

// GetFile fetches metadata for a file including its temporary pre-signed download URL.
func (c *FileCtrl) GetFile(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid file id")
		return
	}

	f, err := c.svc.GetFile(r.Context(), id)
	if err != nil {
		respond.NotFound(w, "file not found")
		return
	}

	respond.OK(w, f)
}

// DeleteFile soft-deletes database tracking metadata and hard-deletes object from S3.
func (c *FileCtrl) DeleteFile(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid file id")
		return
	}

	if err := c.svc.DeleteFile(r.Context(), id); err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	respond.OK(w, map[string]string{"message": "file deleted successfully"})
}

// GetPresignedURL generates temporary download or upload URLs dynamically.
func (c *FileCtrl) GetPresignedURL(w http.ResponseWriter, r *http.Request) {
	operation := r.URL.Query().Get("operation")
	if operation != "upload" && operation != "download" {
		respond.BadRequest(w, "invalid or missing 'operation' query parameter (must be 'upload' or 'download')")
		return
	}

	expiryMinutes, _ := strconv.Atoi(r.URL.Query().Get("expires_in_minutes"))
	if expiryMinutes <= 0 {
		expiryMinutes = 15
	}
	expires := time.Duration(expiryMinutes) * time.Minute

	if operation == "download" {
		idStr := r.URL.Query().Get("file_id")
		id, err := strconv.ParseInt(idStr, 10, 64)
		if err != nil || id <= 0 {
			respond.BadRequest(w, "file_id query parameter is required for download operation")
			return
		}

		url, err := c.svc.GetPresignedDownloadURL(r.Context(), id, expires)
		if err != nil {
			respond.Error(w, http.StatusInternalServerError, err.Error())
			return
		}

		respond.OK(w, map[string]string{"url": url})
		return
	}

	// operation == "upload"
	filename := r.URL.Query().Get("filename")
	contentType := r.URL.Query().Get("content_type")
	folderPath := r.URL.Query().Get("folder_path")
	if filename == "" || contentType == "" {
		respond.BadRequest(w, "filename and content_type query parameters are required for upload operation")
		return
	}
	if folderPath == "" {
		folderPath = "temp"
	}

	url, err := c.svc.GetPresignedUploadURL(r.Context(), folderPath, filename, contentType, expires)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	respond.OK(w, map[string]string{"url": url})
}
