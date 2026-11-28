package controller

import (
	"bytes"
	"encoding/json"
	"io"
	"mime"
	"net/http"
	"os"
	"strconv"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/middleware"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

type CreativeRequestCtrl struct {
	projects domain.ProjectService
	svc      domain.CreativeRequestService
}

func NewCreativeRequestCtrl(svc domain.CreativeRequestService, projects domain.ProjectService) *CreativeRequestCtrl {
	return &CreativeRequestCtrl{svc: svc, projects: projects}
}

func parseUserID(idVal any) int64 {
	if idVal == nil {
		return 0
	}
	switch v := idVal.(type) {
	case int64:
		return v
	case string:
		id, _ := strconv.ParseInt(v, 10, 64)
		return id
	case float64:
		return int64(v)
	case int:
		return int64(v)
	}
	return 0
}

func (c *CreativeRequestCtrl) CreateRequest(w http.ResponseWriter, r *http.Request) {
	idVal, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		respond.Unauthorized(w, "unauthorized")
		return
	}
	clientID := parseUserID(idVal)

	// Parse multipart form up to 50MB
	if err := r.ParseMultipartForm(50 << 20); err != nil {
		respond.BadRequest(w, "invalid multipart form data")
		return
	}

	title := r.FormValue("title")
	serviceType := r.FormValue("service_type")
	priority := r.FormValue("priority")

	if title == "" || serviceType == "" || priority == "" {
		respond.BadRequest(w, "title, service_type, and priority are required")
		return
	}

	var projectID *int64
	if pVal := r.FormValue("project_id"); pVal != "" {
		if pid, err := strconv.ParseInt(pVal, 10, 64); err == nil && pid > 0 {
			projectID = &pid
		}
	}

	role, _ := middleware.RoleFromContext(r.Context())
	if role == "client" && projectID != nil {
		project, err := c.projects.GetProject(r.Context(), *projectID)
		if err != nil || project == nil || project.ClientID == nil || *project.ClientID != clientID {
			respond.NotFound(w, "Project not found.")
			return
		}
	}

	var deadline *time.Time
	if dVal := r.FormValue("deadline"); dVal != "" {
		if t, err := time.Parse(time.RFC3339, dVal); err == nil {
			deadline = &t
		} else if t, err := time.Parse("2006-01-02", dVal); err == nil {
			deadline = &t
		}
	}

	// Parse references files
	var references []io.Reader
	var referenceNames []string
	if r.MultipartForm != nil && r.MultipartForm.File != nil {
		files := r.MultipartForm.File["references"]
		for _, fheader := range files {
			f, err := fheader.Open()
			if err != nil {
				continue
			}
			buf := &bytes.Buffer{}
			if _, err := io.Copy(buf, f); err == nil {
				references = append(references, bytes.NewReader(buf.Bytes()))
				referenceNames = append(referenceNames, fheader.Filename)
			}
			f.Close()
		}
	}

	input := &domain.UploadCreativeRequestInput{
		ClientID:             clientID,
		ProjectID:            projectID,
		Title:                title,
		Description:          r.FormValue("description"),
		ServiceType:          serviceType,
		Priority:             priority,
		Deadline:             deadline,
		TargetAudience:       r.FormValue("target_audience"),
		Platform:             r.FormValue("platform"),
		Dimensions:           r.FormValue("dimensions"),
		ReferenceLinks:       r.FormValue("reference_links"),
		ExpectedDeliverables: r.FormValue("expected_deliverables"),
		BrandGuidelines:      r.FormValue("brand_guidelines"),
		References:           references,
		ReferenceNames:       referenceNames,
	}

	req, err := c.svc.CreateRequest(r.Context(), input)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	respond.Created(w, req)
}

func (c *CreativeRequestCtrl) GetRequest(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid request id")
		return
	}

	req, err := c.svc.GetRequest(r.Context(), id)
	if err != nil {
		respond.NotFound(w, "request not found")
		return
	}

	respond.OK(w, req)
}

func (c *CreativeRequestCtrl) ReferenceFile(open func(string) (*os.File, error)) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
		referenceID, err := strconv.ParseInt(chi.URLParam(r, "referenceID"), 10, 64)
		if err != nil || referenceID <= 0 {
			respond.BadRequest(w, "Invalid reference.")
			return
		}
		brief, err := c.svc.GetRequest(r.Context(), id)
		if err == nil {
			for _, ref := range brief.References {
				if ref.ID != referenceID {
					continue
				}
				file, err := open(ref.S3Key)
				if err != nil {
					break
				}
				defer file.Close()
				info, err := file.Stat()
				if err != nil || !info.Mode().IsRegular() {
					break
				}
				w.Header().Set("Content-Disposition", mime.FormatMediaType("attachment", map[string]string{"filename": ref.Filename}))
				w.Header().Set("Content-Type", "application/octet-stream")
				w.Header().Set("X-Content-Type-Options", "nosniff")
				w.Header().Set("Cache-Control", "private, no-store")
				http.ServeContent(w, r, ref.Filename, info.ModTime(), file)
				return
			}
		}
		respond.NotFound(w, "Reference file not found.")
	}
}

func (c *CreativeRequestCtrl) ListRequests(w http.ResponseWriter, r *http.Request) {
	idVal, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		respond.Unauthorized(w, "unauthorized")
		return
	}
	userID := parseUserID(idVal)
	role, _ := middleware.RoleFromContext(r.Context())

	filter := &domain.CreativeRequestFilter{
		Status: r.URL.Query().Get("status"),
	}

	// Pagination
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	if limit <= 0 {
		limit = 10
	}
	if page <= 0 {
		page = 1
	}
	filter.Limit = limit
	filter.Offset = (page - 1) * limit

	if pVal := r.URL.Query().Get("project_id"); pVal != "" {
		if pid, err := strconv.ParseInt(pVal, 10, 64); err == nil {
			filter.ProjectID = &pid
		}
	}

	if aVal := r.URL.Query().Get("assigned_to"); aVal != "" {
		if aid, err := strconv.ParseInt(aVal, 10, 64); err == nil {
			filter.AssignedTo = &aid
		}
	}

	// Clients can only list requests created by themselves
	if role == "client" {
		filter.ClientID = &userID
	} else if role == "employee" || role == "team" {
		filter.StaffViewerID = &userID
	} else if cVal := r.URL.Query().Get("client_id"); cVal != "" {
		if cid, err := strconv.ParseInt(cVal, 10, 64); err == nil {
			filter.ClientID = &cid
		}
	}

	reqs, total, err := c.svc.ListRequests(r.Context(), filter)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	respond.OK(w, map[string]any{
		"requests": reqs,
		"total":    total,
		"page":     page,
		"limit":    limit,
	})
}

func (c *CreativeRequestCtrl) UpdateStatus(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid request id")
		return
	}

	idVal, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		respond.Unauthorized(w, "unauthorized")
		return
	}
	userID := parseUserID(idVal)

	var body struct {
		Status string `json:"status"`
		Notes  string `json:"notes"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		respond.BadRequest(w, "invalid json body")
		return
	}

	if body.Status == "" {
		respond.BadRequest(w, "status is required")
		return
	}
	if _, role := staffActor(r); role == "client" {
		brief, err := c.svc.GetRequest(r.Context(), id)
		if err != nil || brief.Status != "pending" || body.Status != "rejected" {
			respond.Error(w, http.StatusForbidden, "Clients can only cancel a pending brief here.")
			return
		}
	}

	err = c.svc.UpdateRequestStatus(r.Context(), id, body.Status, userID, body.Notes)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	respond.OK(w, map[string]string{"message": "status updated successfully"})
}

func (c *CreativeRequestCtrl) UpdateProgress(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid request id")
		return
	}

	idVal, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		respond.Unauthorized(w, "unauthorized")
		return
	}
	userID := parseUserID(idVal)

	var body struct {
		Progress int `json:"progress"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		respond.BadRequest(w, "invalid json body")
		return
	}

	if body.Progress < 0 || body.Progress > 100 {
		respond.BadRequest(w, "progress must be between 0 and 100")
		return
	}

	err = c.svc.UpdateRequestProgress(r.Context(), id, body.Progress, userID)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	respond.OK(w, map[string]string{"message": "progress updated successfully"})
}

func (c *CreativeRequestCtrl) AssignDesigner(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid request id")
		return
	}

	idVal, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		respond.Unauthorized(w, "unauthorized")
		return
	}
	userID := parseUserID(idVal)

	var body struct {
		AssignedTo *int64 `json:"assigned_to"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		respond.BadRequest(w, "invalid json body")
		return
	}

	err = c.svc.UpdateRequestAssignee(r.Context(), id, body.AssignedTo, userID)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	respond.OK(w, map[string]string{"message": "assignee updated successfully"})
}

func (c *CreativeRequestCtrl) GetHistory(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid request id")
		return
	}

	history, err := c.svc.GetHistory(r.Context(), id)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	respond.OK(w, history)
}

func (c *CreativeRequestCtrl) DeleteRequest(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid request id")
		return
	}

	err = c.svc.DeleteRequest(r.Context(), id)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	respond.OK(w, map[string]string{"message": "creative request deleted successfully"})
}
