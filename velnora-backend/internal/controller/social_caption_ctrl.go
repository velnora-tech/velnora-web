package controller

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"

	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/middleware"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

type SocialCaptionCtrl struct {
	svc domain.SocialCaptionService
}

func NewSocialCaptionCtrl(svc domain.SocialCaptionService) *SocialCaptionCtrl {
	return &SocialCaptionCtrl{svc: svc}
}

// SaveCaption persists a caption generation result sent from the Next.js API route.
func (c *SocialCaptionCtrl) SaveCaption(w http.ResponseWriter, r *http.Request) {
	idVal, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		respond.Unauthorized(w, "unauthorized")
		return
	}
	userID := parseUserID(idVal)
	var createdBy *int64
	if userID > 0 {
		createdBy = &userID
	}

	var body struct {
		RawUpdate string                       `json:"raw_update"`
		Instagram domain.SocialCaptionPlatform `json:"instagram"`
		LinkedIn  domain.SocialCaptionPlatform `json:"linkedin"`
		Facebook  domain.SocialCaptionPlatform `json:"facebook"`
		WhatsApp  domain.SocialCaptionPlatform `json:"whatsapp"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		respond.BadRequest(w, "invalid json body")
		return
	}
	if strings.TrimSpace(body.RawUpdate) == "" {
		respond.BadRequest(w, "raw_update is required")
		return
	}

	caption := &domain.SocialCaption{
		RawUpdate: body.RawUpdate,
		Instagram: body.Instagram,
		LinkedIn:  body.LinkedIn,
		Facebook:  body.Facebook,
		WhatsApp:  body.WhatsApp,
		CreatedBy: createdBy,
	}

	if err := c.svc.Save(r.Context(), caption); err != nil {
		respond.Internal(w, "save social caption", err)
		return
	}

	respond.Created(w, caption)
}

// ListCaptions returns paginated history, scoped to the requesting user for staff.
func (c *SocialCaptionCtrl) ListCaptions(w http.ResponseWriter, r *http.Request) {
	idVal, ok := middleware.UserIDFromContext(r.Context())
	if !ok {
		respond.Unauthorized(w, "unauthorized")
		return
	}
	var ownerID *int64
	if role, _ := middleware.RoleFromContext(r.Context()); role != "admin" {
		userID := parseUserID(idVal)
		ownerID = &userID
	}

	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	requestedPage, _ := strconv.ParseInt(r.URL.Query().Get("page"), 10, 32)
	page := int(requestedPage)
	if limit <= 0 {
		limit = 20
	}
	limit = min(limit, 100)
	if page <= 0 {
		page = 1
	}
	offset := (page - 1) * limit

	captions, total, err := c.svc.List(r.Context(), ownerID, limit, offset)
	if err != nil {
		respond.Internal(w, "list social captions", err)
		return
	}

	respond.OK(w, map[string]any{
		"captions": captions,
		"total":    total,
		"page":     page,
		"limit":    limit,
	})
}
