package controller

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/velnora/velnora-backend/internal/domain"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

type BlogCtrl struct {
	svc domain.BlogService
}

func NewBlogCtrl(svc domain.BlogService) *BlogCtrl {
	return &BlogCtrl{svc: svc}
}

func (c *BlogCtrl) ListPosts(w http.ResponseWriter, r *http.Request) {
	posts, err := c.svc.ListPosts(r.Context())
	if err != nil {
		respond.Internal(w, "BlogCtrl.ListPosts", err)
		return
	}
	respond.OK(w, posts)
}

func (c *BlogCtrl) GetPost(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid blog post id")
		return
	}
	post, err := c.svc.GetPost(r.Context(), id)
	if err != nil {
		respond.Internal(w, "BlogCtrl.GetPost", err)
		return
	}
	respond.OK(w, post)
}

func (c *BlogCtrl) CreatePost(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Category     string `json:"category"`
		ReadTime     string `json:"read_time"`
		Date         string `json:"date"`
		AuthorName   string `json:"author_name"`
		AuthorRole   string `json:"author_role"`
		AuthorAvatar string `json:"author_avatar"`
		Title        string `json:"title"`
		Excerpt      string `json:"excerpt"`
		Image        string `json:"image"`
		BadgeStyle   string `json:"badge_style"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid request body")
		return
	}
	if req.Title == "" || req.Excerpt == "" {
		respond.BadRequest(w, "title and excerpt are required")
		return
	}

	post, err := c.svc.CreatePost(r.Context(), req.Category, req.ReadTime, req.Date, req.AuthorName, req.AuthorRole, req.AuthorAvatar, req.Title, req.Excerpt, req.Image, req.BadgeStyle)
	if err != nil {
		respond.Internal(w, "BlogCtrl.CreatePost", err)
		return
	}
	respond.Created(w, post)
}

func (c *BlogCtrl) UpdatePost(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid blog post id")
		return
	}

	var req struct {
		Category     string `json:"category"`
		ReadTime     string `json:"read_time"`
		Date         string `json:"date"`
		AuthorName   string `json:"author_name"`
		AuthorRole   string `json:"author_role"`
		AuthorAvatar string `json:"author_avatar"`
		Title        string `json:"title"`
		Excerpt      string `json:"excerpt"`
		Image        string `json:"image"`
		BadgeStyle   string `json:"badge_style"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.BadRequest(w, "invalid request body")
		return
	}
	if req.Title == "" || req.Excerpt == "" {
		respond.BadRequest(w, "title and excerpt are required")
		return
	}

	post, err := c.svc.UpdatePost(r.Context(), id, req.Category, req.ReadTime, req.Date, req.AuthorName, req.AuthorRole, req.AuthorAvatar, req.Title, req.Excerpt, req.Image, req.BadgeStyle)
	if err != nil {
		respond.Internal(w, "BlogCtrl.UpdatePost", err)
		return
	}
	respond.OK(w, post)
}

func (c *BlogCtrl) DeletePost(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.BadRequest(w, "invalid blog post id")
		return
	}

	if err := c.svc.DeletePost(r.Context(), id); err != nil {
		respond.Internal(w, "BlogCtrl.DeletePost", err)
		return
	}
	respond.OK(w, map[string]string{"status": "deleted"})
}
