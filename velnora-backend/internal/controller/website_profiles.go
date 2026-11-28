package controller

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"errors"
	"image"
	_ "image/jpeg"
	_ "image/png"
	"net/http"
	"net/url"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

type WebsiteProfiles struct {
	DB                 *pgxpool.Pool
	CanManageHierarchy func(*http.Request) bool
}

type websiteProfile struct {
	ID           int64   `json:"id"`
	Kind         string  `json:"kind"`
	Name         string  `json:"name"`
	Role         string  `json:"role"`
	Body         string  `json:"body"`
	Caption      string  `json:"caption"`
	Photo        string  `json:"photo"`
	Cutout       string  `json:"cutout"`
	Published    bool    `json:"published"`
	ParentID     *int64  `json:"parent_id"`
	EmployeeID   *int64  `json:"employee_id,omitempty"`
	LinkedInURL  *string `json:"linkedin_url,omitempty"`
	InstagramURL *string `json:"instagram_url,omitempty"`
	Leadership   bool    `json:"leadership,omitempty" db:"-"`
}

const profileColumns = "id, kind, name, role, CASE WHEN $1 AND kind='team' THEN '' ELSE body END, caption, photo, cutout, published, parent_id, CASE WHEN $1 THEN NULL ELSE employee_id END, NULLIF(linkedin_url, ''), NULLIF(instagram_url, '')"
const maxProfilePhoto = 512 << 10
const activeProfileEmployee = "role IN ('employee','team') AND removed_at IS NULL AND length(trim(name)) BETWEEN 1 AND 160"

func (c WebsiteProfiles) Public(w http.ResponseWriter, r *http.Request) { c.list(w, r, true) }
func (c WebsiteProfiles) Admin(w http.ResponseWriter, r *http.Request)  { c.list(w, r, false) }

func (c WebsiteProfiles) Employees(w http.ResponseWriter, r *http.Request) {
	type employeeOption struct {
		ID   int64  `json:"id"`
		Name string `json:"name"`
	}
	rows, err := c.DB.Query(r.Context(), "SELECT id, trim(name) FROM users WHERE "+activeProfileEmployee+" ORDER BY lower(trim(name)),id")
	if err != nil {
		respond.Internal(w, "List eligible profile employees", err)
		return
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[employeeOption])
	if err != nil {
		respond.Internal(w, "Read eligible profile employees", err)
		return
	}
	respond.OK(w, items)
}

func (c WebsiteProfiles) list(w http.ResponseWriter, r *http.Request, public bool) {
	rows, err := c.DB.Query(r.Context(), "SELECT "+profileColumns+" FROM website_profiles WHERE NOT $1 OR published ORDER BY id", public)
	if err != nil {
		respond.Internal(w, "List website profiles", err)
		return
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[websiteProfile])
	if err != nil {
		respond.Internal(w, "List website profiles", err)
		return
	}
	respond.OK(w, items)
}

func (c WebsiteProfiles) Save(w http.ResponseWriter, r *http.Request) {
	var item websiteProfile
	maxBody := int64(2*base64.StdEncoding.EncodedLen(maxProfilePhoto) + (32 << 10))
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBody)).Decode(&item); err != nil {
		respond.BadRequest(w, "Invalid profile")
		return
	}
	item.Name, item.Role, item.Body, item.Photo = strings.TrimSpace(item.Name), strings.TrimSpace(item.Role), strings.TrimSpace(item.Body), strings.TrimSpace(item.Photo)
	item.Caption = strings.TrimSpace(item.Caption)
	if (item.Kind != "team" && item.Kind != "testimonial") || (item.Kind == "testimonial" && (item.Name == "" || item.Body == "")) ||
		len([]rune(item.Name)) > 160 || len(item.Role) > 160 || len(item.Body) > 3500 {
		respond.BadRequest(w, "Enter a name and description within the stated limits.")
		return
	}
	if item.Kind == "testimonial" {
		empty := ""
		item.LinkedInURL, item.InstagramURL = &empty, &empty
		item.EmployeeID = nil
		item.ParentID = nil
		item.Caption = ""
		item.Photo = ""
		item.Cutout = ""
	}
	if !validProfileSocial(item.LinkedInURL, "linkedin.com", "in") || !validProfileSocial(item.InstagramURL, "instagram.com", "") {
		respond.BadRequest(w, "Enter an HTTPS LinkedIn or Instagram profile link, or leave the field empty.")
		return
	}
	if len([]rune(item.Caption)) > 140 {
		respond.BadRequest(w, "Keep the short caption to 140 characters.")
		return
	}
	if !validProfilePhoto(item.Photo) {
		respond.BadRequest(w, "Choose a JPEG or PNG photo within the upload limit.")
		return
	}
	if item.Cutout != "" && (item.Photo == "" || !strings.HasPrefix(item.Cutout, "data:image/png;base64,") || !validProfilePhoto(item.Cutout)) {
		respond.BadRequest(w, "Choose a valid PNG cutout with an original photo.")
		return
	}
	query := "INSERT INTO website_profiles (kind, name, role, body, caption, photo, cutout, parent_id, employee_id, linkedin_url, instagram_url) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,COALESCE($10,''),COALESCE($11,''))"
	var id int64
	if raw := chi.URLParam(r, "id"); raw != "" {
		var err error
		id, err = strconv.ParseInt(raw, 10, 64)
		if err != nil || id <= 0 {
			respond.BadRequest(w, "Invalid profile ID")
			return
		}
		query = "UPDATE website_profiles SET kind=$1, name=$2, role=$3, body=$4, caption=$5, photo=$6, cutout=$7, parent_id=$8, employee_id=$9, linkedin_url=COALESCE($10,linkedin_url), instagram_url=COALESCE($11,instagram_url) WHERE id=$12"
	}
	ctx := r.Context()
	tx, err := c.DB.Begin(ctx)
	if err != nil {
		respond.Internal(w, "Begin website profile save", err)
		return
	}
	defer tx.Rollback(ctx)
	if _, err := tx.Exec(ctx, "SELECT pg_advisory_xact_lock_shared(70511, 35)"); err != nil {
		respond.Internal(w, "Read staff configuration", err)
		return
	}
	// Serialize hierarchy edits so concurrent moves cannot create a cycle.
	if _, err := tx.Exec(ctx, "LOCK TABLE website_profiles IN SHARE ROW EXCLUSIVE MODE"); err != nil {
		respond.Internal(w, "Lock website profile hierarchy", err)
		return
	}
	var existingParent, existingEmployee *int64
	var existingKind, existingRole, existingName string
	var existingPublished bool
	if id != 0 {
		err = tx.QueryRow(ctx, "SELECT parent_id, kind, role, employee_id, name, published FROM website_profiles WHERE id=$1", id).Scan(&existingParent, &existingKind, &existingRole, &existingEmployee, &existingName, &existingPublished)
		if errors.Is(err, pgx.ErrNoRows) {
			respond.NotFound(w, "Profile not found")
			return
		}
		if err != nil {
			respond.Internal(w, "Load website profile hierarchy", err)
			return
		}
	}
	if item.Kind == "team" {
		if item.Leadership && (c.CanManageHierarchy == nil || !c.CanManageHierarchy(r)) {
			respond.Error(w, http.StatusForbidden, "Only the super admin can add a leadership profile.")
			return
		}
		switch {
		case item.EmployeeID == nil && existingKind == "team":
			item.EmployeeID = existingEmployee
			item.Name = existingName
		case item.EmployeeID == nil:
			respond.BadRequest(w, "Select an active employee for this team profile.")
			return
		default:
			if item.Leadership {
				err = tx.QueryRow(ctx, `SELECT trim(u.name) FROM users u JOIN staff_roles r ON r.lead_id=u.id
					WHERE u.id=$1 AND r.title=$2 AND u.removed_at IS NULL AND u.role IN ('admin','employee','team')`, *item.EmployeeID, item.Role).Scan(&item.Name)
			} else {
				err = tx.QueryRow(ctx, "SELECT trim(name) FROM users WHERE id=$1 AND "+activeProfileEmployee+" FOR SHARE", *item.EmployeeID).Scan(&item.Name)
			}
			if errors.Is(err, pgx.ErrNoRows) && existingEmployee != nil && *existingEmployee == *item.EmployeeID {
				item.Name = existingName
			} else if errors.Is(err, pgx.ErrNoRows) {
				if item.Leadership {
					respond.BadRequest(w, "Select an active lead appointed to this role.")
				} else {
					respond.BadRequest(w, "Select an active employee for this team profile.")
				}
				return
			} else if err != nil {
				respond.Internal(w, "Validate profile employee", err)
				return
			}
			var alreadyUsed bool
			err = tx.QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM website_profiles WHERE employee_id=$1 AND id<>$2)", *item.EmployeeID, id).Scan(&alreadyUsed)
			if err != nil {
				respond.Internal(w, "Check employee profile", err)
				return
			}
			if alreadyUsed {
				respond.Error(w, http.StatusConflict, "This employee already has a team profile.")
				return
			}
		}
	}
	if c.CanManageHierarchy != nil && !c.CanManageHierarchy(r) {
		if (id != 0 && existingKind != item.Kind) ||
			(item.Kind == "team" && item.Role != existingRole) ||
			(item.Kind == "team" && existingPublished && ((existingEmployee == nil) != (item.EmployeeID == nil) ||
				(existingEmployee != nil && *existingEmployee != *item.EmployeeID))) ||
			(existingParent == nil) != (item.ParentID == nil) ||
			(existingParent != nil && *existingParent != *item.ParentID) {
			respond.Error(w, http.StatusForbidden, "Only the super admin can change public team roles and reporting lines.")
			return
		}
	}
	if item.Kind == "team" && item.Role != "" {
		var valid bool
		err = tx.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM staff_roles WHERE title=$1)
			OR EXISTS (SELECT 1 FROM website_profiles WHERE id=$2 AND kind='team' AND role=$1)`, item.Role, id).Scan(&valid)
		if err != nil {
			respond.Internal(w, "Check profile role", err)
			return
		}
		if !valid {
			respond.BadRequest(w, "Select a predefined role from Staff hierarchy.")
			return
		}
	}
	if item.ParentID != nil {
		var valid bool
		err = tx.QueryRow(ctx, `WITH RECURSIVE ancestors AS (
			SELECT id, parent_id FROM website_profiles WHERE id=$1 AND kind='team'
			UNION
			SELECT p.id, p.parent_id FROM website_profiles p JOIN ancestors a ON p.id=a.parent_id
		) SELECT EXISTS (SELECT 1 FROM ancestors) AND NOT EXISTS (SELECT 1 FROM ancestors WHERE id=$2)`, *item.ParentID, id).Scan(&valid)
		if err != nil {
			respond.Internal(w, "Validate team branch", err)
			return
		}
		if !valid {
			respond.BadRequest(w, "Choose a team profile outside this member's branch.")
			return
		}
	}
	if id != 0 && item.Kind == "testimonial" {
		var hasChildren bool
		err = tx.QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM website_profiles WHERE parent_id=$1)", id).Scan(&hasChildren)
		if err != nil {
			respond.Internal(w, "Check team branch", err)
			return
		}
		if hasChildren {
			respond.BadRequest(w, "Move this member's direct reports before changing the content type.")
			return
		}
	}
	args := []any{item.Kind, item.Name, item.Role, item.Body, item.Caption, item.Photo, item.Cutout, item.ParentID, item.EmployeeID, item.LinkedInURL, item.InstagramURL}
	if id != 0 {
		args = append(args, id)
	}
	err = tx.QueryRow(ctx, query+" RETURNING id, published, NULLIF(linkedin_url, ''), NULLIF(instagram_url, '')", args...).Scan(&item.ID, &item.Published, &item.LinkedInURL, &item.InstagramURL)
	if errors.Is(err, pgx.ErrNoRows) {
		respond.NotFound(w, "Profile not found")
	} else if err != nil {
		respond.Internal(w, "Save website profile", err)
	} else if err = tx.Commit(ctx); err != nil {
		respond.Internal(w, "Commit website profile", err)
	} else {
		item.Leadership = false
		respond.OK(w, item)
	}
}

func validProfileSocial(value *string, domain, prefix string) bool {
	if value == nil {
		return true
	}
	*value = strings.TrimSpace(*value)
	if *value == "" {
		return true
	}
	address, err := url.Parse(*value)
	if len(*value) > 2048 || err != nil || address.Scheme != "https" || address.User != nil || address.Port() != "" {
		return false
	}
	host := strings.ToLower(address.Hostname())
	if host != domain && host != "www."+domain {
		return false
	}
	path := strings.Trim(address.Path, "/")
	if prefix != "" {
		var ok bool
		path, ok = strings.CutPrefix(path, prefix+"/")
		if !ok {
			return false
		}
	}
	return path != "" && !strings.Contains(path, "/") && path != "." && path != ".."
}

func validProfilePhoto(photo string) bool {
	if photo == "" {
		return true
	}
	if prefix, value, ok := strings.Cut(photo, ","); ok && strings.HasPrefix(prefix, "data:") {
		if prefix != "data:image/jpeg;base64" && prefix != "data:image/png;base64" {
			return false
		}
		data, err := base64.StdEncoding.DecodeString(value)
		if err != nil || len(data) > maxProfilePhoto {
			return false
		}
		config, format, err := image.DecodeConfig(bytes.NewReader(data))
		expected := "data:image/" + format + ";base64"
		if err != nil || prefix != expected || config.Width < 1 || config.Height < 1 || config.Width > 1200 || config.Height > 1200 {
			return false
		}
		_, _, err = image.Decode(bytes.NewReader(data))
		return err == nil
	}
	address, err := url.Parse(photo)
	return len(photo) <= 2048 && err == nil && address.Scheme == "https" && address.Hostname() != "" && address.User == nil
}

func (c WebsiteProfiles) SetPublished(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil || id <= 0 {
		respond.BadRequest(w, "Invalid profile ID")
		return
	}
	var body struct {
		Published *bool `json:"published"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&body); err != nil || body.Published == nil {
		respond.BadRequest(w, "Specify whether the profile should be published.")
		return
	}
	canPublishTeam := c.CanManageHierarchy != nil && c.CanManageHierarchy(r)
	tag, err := c.DB.Exec(r.Context(), "UPDATE website_profiles SET published=$1 WHERE id=$2 AND (kind <> 'team' OR $3)", *body.Published, id, canPublishTeam)
	if err != nil {
		respond.Internal(w, "Set website profile visibility", err)
	} else if tag.RowsAffected() == 0 {
		var isTeam bool
		err := c.DB.QueryRow(r.Context(), "SELECT kind='team' FROM website_profiles WHERE id=$1", id).Scan(&isTeam)
		if err != nil && !errors.Is(err, pgx.ErrNoRows) {
			respond.Internal(w, "Check website profile visibility", err)
			return
		}
		if isTeam && !canPublishTeam {
			respond.Error(w, http.StatusForbidden, "Only the super admin can publish or hide team profiles.")
			return
		}
		respond.NotFound(w, "Profile not found")
	} else {
		respond.OK(w, body)
	}
}
