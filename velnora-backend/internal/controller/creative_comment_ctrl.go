package controller

import (
	"bytes"
	"io"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/middleware"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

type CreativeCommentCtrl struct {
	svc domain.CreativeCommentService
}

func NewCreativeCommentCtrl(svc domain.CreativeCommentService) *CreativeCommentCtrl {
	return &CreativeCommentCtrl{svc: svc}
}

func (c *CreativeCommentCtrl) AddComment(w http.ResponseWriter, r *http.Request) {
	idVal, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		respond.Unauthorized(w, "unauthorized")
		return
	}
	senderID := parseUserID(idVal)

	// Parse multipart up to 20MB
	if err := r.ParseMultipartForm(20 << 20); err != nil {
		respond.BadRequest(w, "invalid multipart form")
		return
	}

	message := r.FormValue("message")
	if message == "" {
		respond.BadRequest(w, "message is required")
		return
	}

	input := &domain.AddCommentInput{
		SenderID: senderID,
		Message:  message,
	}

	// Determine if comment is for Asset or Creative Request
	if reqIDStr := chi.URLParam(r, "requestId"); reqIDStr != "" {
		if reqID, err := strconv.ParseInt(reqIDStr, 10, 64); err == nil {
			input.CreativeRequestID = &reqID
		}
	} else if assetIDStr := chi.URLParam(r, "assetId"); assetIDStr != "" {
		if assetID, err := strconv.ParseInt(assetIDStr, 10, 64); err == nil {
			input.AssetID = &assetID
		}
	}

	if input.CreativeRequestID == nil && input.AssetID == nil {
		respond.BadRequest(w, "comment must be linked to a request or asset")
		return
	}

	// Parse attachment if exists
	file, header, err := r.FormFile("attachment")
	if err == nil {
		defer file.Close()
		buf := &bytes.Buffer{}
		if _, err := io.Copy(buf, file); err == nil {
			input.Attachment = bytes.NewReader(buf.Bytes())
			input.AttachmentName = header.Filename
		}
	}

	comment, err := c.svc.AddComment(r.Context(), input)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	respond.Created(w, comment)
}

func (c *CreativeCommentCtrl) ListComments(w http.ResponseWriter, r *http.Request) {
	var comments []*domain.CreativeComment
	var err error

	if reqIDStr := chi.URLParam(r, "requestId"); reqIDStr != "" {
		if reqID, errID := strconv.ParseInt(reqIDStr, 10, 64); errID == nil {
			comments, err = c.svc.ListCommentsByRequest(r.Context(), reqID)
		} else {
			respond.BadRequest(w, "invalid request id")
			return
		}
	} else if assetIDStr := chi.URLParam(r, "assetId"); assetIDStr != "" {
		if assetID, errID := strconv.ParseInt(assetIDStr, 10, 64); errID == nil {
			comments, err = c.svc.ListCommentsByAsset(r.Context(), assetID)
		} else {
			respond.BadRequest(w, "invalid asset id")
			return
		}
	}

	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	respond.OK(w, comments)
}
