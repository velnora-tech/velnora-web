package controller

import (
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/velnora/velnora-backend/internal/platform/middleware"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

type StaffWorkflow struct {
	DB            *pgxpool.Pool
	SuperAdminID  int64
	DiscordEvents bool
}

func (c StaffWorkflow) IsSuperAdmin(r *http.Request) bool {
	id, role := staffActor(r)
	return role == "admin" && id > 0 && id == c.SuperAdminID
}

func staffActor(r *http.Request) (int64, string) {
	id, _ := middleware.UserIDFromContext(r.Context())
	role, _ := middleware.RoleFromContext(r.Context())
	return parseUserID(id), role
}

func (c StaffWorkflow) RequireSuperAdmin(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !c.IsSuperAdmin(r) {
			respond.Error(w, http.StatusForbidden, "Super admin access is required.")
			return
		}
		next.ServeHTTP(w, r)
	})
}

type staffNode struct {
	ID             int64   `json:"id"`
	Name           string  `json:"name"`
	Role           string  `json:"role"`
	Title          string  `json:"title"`
	ManagerID      *int64  `json:"manager_id"`
	Qualifications []int64 `json:"qualifications"`
}

type assignmentPhase struct {
	ID      int16  `json:"id"`
	Label   string `json:"label"`
	OwnerID *int64 `json:"owner_id"`
	RoleID  *int64 `json:"role_id"`
}

const staffRoles = "role IN ('admin','employee','team','hr') AND removed_at IS NULL"
const lockWorkflowConfig = "SELECT pg_advisory_xact_lock(70511, 35)"

func (c StaffWorkflow) Structure(w http.ResponseWriter, r *http.Request) {
	actor, _ := staffActor(r)
	if !c.IsSuperAdmin(r) {
		c.myTeamStructure(w, r, actor)
		return
	}
	ctx := r.Context()
	rows, err := c.DB.Query(ctx, "SELECT id,name,role,staff_title,manager_id,ARRAY(SELECT role_id FROM staff_role_qualifications WHERE user_id=users.id ORDER BY role_id) FROM users WHERE "+staffRoles+" ORDER BY name,id")
	if err != nil {
		respond.Internal(w, "Load staff hierarchy", err)
		return
	}
	nodes, err := pgx.CollectRows(rows, pgx.RowToStructByPos[staffNode])
	if err != nil {
		respond.Internal(w, "Read staff hierarchy", err)
		return
	}
	rows, err = c.DB.Query(ctx, "SELECT id,label,owner_id,role_id FROM assignment_phases ORDER BY id")
	if err != nil {
		respond.Internal(w, "Load assignment phases", err)
		return
	}
	phases, err := pgx.CollectRows(rows, pgx.RowToStructByPos[assignmentPhase])
	if err != nil {
		respond.Internal(w, "Read assignment phases", err)
		return
	}
	roles, err := c.roleCatalog(r)
	if err != nil {
		respond.Internal(w, "Load role catalog", err)
		return
	}
	respond.OK(w, map[string]any{"roles": roles, "staff": nodes, "phases": phases, "can_manage": true, "super_admin_id": c.SuperAdminID, "viewer_id": actor})
}

func (c StaffWorkflow) SaveStaff(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var input struct {
		ManagerID      *int64  `json:"manager_id"`
		Title          string  `json:"title"`
		Qualifications []int64 `json:"qualifications"`
		MakeAdmin      bool    `json:"make_admin"`
	}
	if id <= 0 || err != nil || json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&input) != nil || len(input.Title) > 160 {
		respond.BadRequest(w, "Choose a staff member and enter a title of up to 160 characters.")
		return
	}
	ctx := r.Context()
	tx, err := c.DB.Begin(ctx)
	if err != nil {
		respond.Internal(w, "Begin hierarchy update", err)
		return
	}
	defer tx.Rollback(ctx)
	if _, err = tx.Exec(ctx, lockWorkflowConfig); err != nil {
		respond.Internal(w, "Lock workflow configuration", err)
		return
	}
	if _, err = tx.Exec(ctx, "LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE"); err != nil {
		respond.Internal(w, "Lock staff hierarchy", err)
		return
	}
	if input.ManagerID != nil {
		var valid bool
		err := tx.QueryRow(ctx, `WITH RECURSIVE chain AS (
			SELECT id,manager_id FROM users WHERE id=$1 AND `+staffRoles+`
			UNION SELECT u.id,u.manager_id FROM users u JOIN chain c ON u.id=c.manager_id
		) SELECT EXISTS (SELECT 1 FROM chain) AND NOT EXISTS (SELECT 1 FROM chain WHERE id=$2)`, *input.ManagerID, id).Scan(&valid)
		if err != nil {
			respond.Internal(w, "Check reporting line", err)
			return
		}
		if !valid {
			respond.BadRequest(w, "Choose an active manager outside this member's own branch.")
			return
		}
	}
	tag, err := tx.Exec(ctx, "UPDATE users SET manager_id=$1,staff_title=$2,role=CASE WHEN $3 THEN 'admin' ELSE role END WHERE id=$4 AND "+staffRoles,
		input.ManagerID, strings.TrimSpace(input.Title), input.MakeAdmin, id)
	if err != nil {
		respond.Internal(w, "Save reporting line", err)
		return
	}
	if tag.RowsAffected() == 0 {
		respond.NotFound(w, "Staff member not found.")
		return
	}
	if input.Qualifications != nil {
		_, err = tx.Exec(ctx, "DELETE FROM staff_role_qualifications WHERE user_id=$1", id)
		if err == nil {
			_, err = tx.Exec(ctx, `INSERT INTO staff_role_qualifications(user_id,role_id)
        SELECT $1,role_id FROM unnest($2::bigint[]) AS roles(role_id) ON CONFLICT DO NOTHING`, id, input.Qualifications)
		}
		if err != nil {
			respond.BadRequest(w, "Choose valid staff qualifications.")
			return
		}
	}
	if err := tx.Commit(ctx); err != nil {
		respond.Internal(w, "Commit reporting line", err)
		return
	}
	respond.OK(w, map[string]bool{"saved": true})
}

func (c StaffWorkflow) SavePhase(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 16)
	var input struct {
		OwnerID *int64 `json:"owner_id"`
		RoleID  *int64 `json:"role_id"`
	}
	if id < 1 || id > 5 || err != nil || json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&input) != nil {
		respond.BadRequest(w, "Choose a valid phase and owner.")
		return
	}
	ctx := r.Context()
	tx, err := c.DB.Begin(ctx)
	if err != nil {
		respond.Internal(w, "Begin phase owner update", err)
		return
	}
	defer tx.Rollback(ctx)
	if _, err = tx.Exec(ctx, lockWorkflowConfig); err != nil {
		respond.Internal(w, "Lock workflow configuration", err)
		return
	}
	var current *int64
	err = tx.QueryRow(ctx, "SELECT owner_id FROM assignment_phases WHERE id=$1", id).Scan(&current)
	if err != nil {
		respond.Internal(w, "Read phase owner", err)
		return
	}
	if input.RoleID != nil {
		if err = tx.QueryRow(ctx, "SELECT lead_id FROM staff_roles WHERE id=$1", *input.RoleID).Scan(&input.OwnerID); err != nil {
			respond.BadRequest(w, "Choose a role from the catalog.")
			return
		}
	}
	tag, err := tx.Exec(ctx, `UPDATE assignment_phases SET owner_id=$1,role_id=$3 WHERE id=$2 AND
		(($1::bigint IS NULL AND NOT EXISTS (SELECT 1 FROM creative_requests WHERE phase_id=$2 AND status<>'completed'))
		OR EXISTS (SELECT 1 FROM users WHERE id=$1 AND role IN ('admin','employee','team') AND removed_at IS NULL))`, input.OwnerID, id, input.RoleID)
	if err != nil {
		respond.Internal(w, "Save phase owner", err)
		return
	}
	if tag.RowsAffected() == 0 {
		respond.BadRequest(w, "Choose an active staff member. A phase with active work needs an owner.")
		return
	}
	if input.OwnerID != nil && (current == nil || *current != *input.OwnerID) {
		_, err = tx.Exec(ctx, "UPDATE creative_requests SET assigned_to=$1,updated_at=now() WHERE phase_id=$2 AND status<>'completed'", input.OwnerID, id)
		if err == nil {
			_, err = tx.Exec(ctx, "DELETE FROM assignment_collaborators a USING creative_requests cr WHERE a.brief_id=cr.id AND cr.phase_id=$1 AND cr.status<>'completed'", id)
		}
		if err != nil {
			respond.Internal(w, "Transfer active assignments", err)
			return
		}
	}
	if err = tx.Commit(ctx); err != nil {
		respond.Internal(w, "Commit phase owner", err)
		return
	}
	respond.OK(w, map[string]bool{"saved": true})
}

type workflowBrief struct {
	ID             int64   `json:"id"`
	Title          string  `json:"title"`
	Description    string  `json:"description"`
	Status         string  `json:"status"`
	PhaseID        *int16  `json:"phase_id"`
	Phase          string  `json:"phase"`
	OwnerID        *int64  `json:"owner_id"`
	AssigneeID     *int64  `json:"assigned_to"`
	Progress       int     `json:"progress"`
	DesignApproved bool    `json:"design_approved"`
	ReviewRound    int     `json:"design_review_round"`
	RoleID         *int64  `json:"role_id"`
	Collaborators  []int64 `json:"collaborators"`
}

const reportsCTE = `WITH RECURSIVE reports AS (
	SELECT id FROM users WHERE id=$1 AND removed_at IS NULL
	UNION SELECT u.id FROM users u JOIN reports r ON u.manager_id=r.id WHERE u.removed_at IS NULL
) `

func (c StaffWorkflow) Queue(w http.ResponseWriter, r *http.Request) {
	actor, role := staffActor(r)
	query := reportsCTE + `SELECT cr.id,cr.title,COALESCE(cr.description,''),cr.status,cr.phase_id,COALESCE(p.label,''),p.owner_id,cr.assigned_to,cr.progress,cr.design_approved_at IS NOT NULL,cr.design_review_round,p.role_id,ARRAY(SELECT user_id FROM assignment_collaborators WHERE brief_id=cr.id ORDER BY user_id)
	FROM creative_requests cr LEFT JOIN assignment_phases p ON cr.phase_id=p.id
	WHERE ($2='admin' AND (cr.phase_id IS NOT NULL OR cr.status IN ('pending','assigned','working','designing')))
	   OR ($2='client' AND cr.client_id=$1 AND cr.phase_id IS NOT NULL)
	   OR ($2 IN ('employee','team','hr') AND cr.phase_id IS NOT NULL AND
	       (cr.assigned_to IN (SELECT id FROM reports) OR EXISTS (SELECT 1 FROM assignment_collaborators a JOIN reports r ON r.id=a.user_id WHERE a.brief_id=cr.id) OR p.owner_id IN (SELECT id FROM reports)))
	ORDER BY cr.updated_at DESC,cr.id DESC`
	rows, err := c.DB.Query(r.Context(), query, actor, role)
	if err != nil {
		respond.Internal(w, "Load assignment queue", err)
		return
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[workflowBrief])
	if err != nil {
		respond.Internal(w, "Read assignment queue", err)
		return
	}
	respond.OK(w, items)
}

func (c StaffWorkflow) Transition(w http.ResponseWriter, r *http.Request) {
	actor, role := staffActor(r)
	if actor <= 0 {
		respond.Error(w, http.StatusForbidden, "Sign in with a staff account to record an assignment update.")
		return
	}
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var input struct {
		Action      string  `json:"action"`
		PhaseID     *int16  `json:"phase_id"`
		AssigneeIDs []int64 `json:"assignee_ids"`
		AssigneeID  *int64  `json:"assigned_to"`
		Progress    *int    `json:"progress"`
		ReviewRound int     `json:"design_review_round"`
	}
	if id <= 0 || err != nil || json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&input) != nil {
		respond.BadRequest(w, "Invalid assignment update.")
		return
	}
	ctx := r.Context()
	tx, err := c.DB.Begin(ctx)
	if err != nil {
		respond.Internal(w, "Begin assignment update", err)
		return
	}
	defer tx.Rollback(ctx)
	if _, err = tx.Exec(ctx, "SELECT pg_advisory_xact_lock_shared(70511, 35)"); err != nil {
		respond.Internal(w, "Read workflow configuration", err)
		return
	}
	if c.DiscordEvents {
		if _, err = tx.Exec(ctx, "SET LOCAL velnora.discord_workflow = 'on'"); err != nil {
			respond.Internal(w, "Enable assignment notifications", err)
			return
		}
	}
	var phase *int16
	var client int64
	var assignedTo *int64
	var status string
	var approved bool
	var reviewRound int
	err = tx.QueryRow(ctx, `SELECT phase_id,client_id,status,design_approved_at IS NOT NULL,assigned_to,design_review_round
		FROM creative_requests WHERE id=$1 FOR UPDATE`, id).Scan(&phase, &client, &status, &approved, &assignedTo, &reviewRound)
	if errors.Is(err, pgx.ErrNoRows) {
		respond.NotFound(w, "Assignment not found.")
		return
	}
	if err != nil {
		respond.Internal(w, "Load assignment", err)
		return
	}
	var owner, roleID *int64
	if phase != nil {
		if err = tx.QueryRow(ctx, "SELECT owner_id,role_id FROM assignment_phases WHERE id=$1 FOR SHARE", *phase).Scan(&owner, &roleID); err != nil {
			respond.Internal(w, "Load current phase owner", err)
			return
		}
	}
	owns := c.IsSuperAdmin(r) || (role != "client" && owner != nil && *owner == actor)
	isAssignee := role != "client" && assignedTo != nil && *assignedTo == actor
	if role != "client" && !isAssignee {
		if err = tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM assignment_collaborators WHERE brief_id=$1 AND user_id=$2)", id, actor).Scan(&isAssignee); err != nil {
			respond.Internal(w, "Check assigned employees", err)
			return
		}
	}
	if (role == "client" && actor != client) || (role != "client" && role != "admin" && !owns && !isAssignee) {
		respond.NotFound(w, "Assignment not found.")
		return
	}
	if (phase == nil) != (input.PhaseID == nil) || (phase != nil && *phase != *input.PhaseID) {
		respond.Error(w, http.StatusConflict, "The assignment has moved. Refresh the queue.")
		return
	}
	design := phase != nil && *phase == 2
	if (input.Action == "approve-design" || input.Action == "revise-design") && input.ReviewRound != reviewRound {
		respond.Error(w, http.StatusConflict, "A newer design review is available. Refresh the queue.")
		return
	}
	var note string
	switch input.Action {
	case "start":
		if role != "admin" || phase != nil || (status != "pending" && status != "assigned" && status != "working" && status != "designing") {
			respond.Error(w, http.StatusForbidden, "Only an admin can start an eligible assignment.")
			return
		}
	case "submit-design":
		if !owns || !design || status != "designing" {
			respond.Error(w, http.StatusForbidden, "The design owner can submit an active design for client approval.")
			return
		}
		status, note = "review", "Design sent for final client approval"
		_, err = tx.Exec(ctx, "UPDATE creative_requests SET status=$1,design_review_round=design_review_round+1,updated_at=now() WHERE id=$2", status, id)
	case "approve-design":
		if role != "client" || actor != client || !design || status != "review" || approved {
			respond.Error(w, http.StatusForbidden, "The assignment's client can approve a submitted design once.")
			return
		}
		note = "Final design approved by the client"
		_, err = tx.Exec(ctx, "UPDATE creative_requests SET design_approved_at=now(),updated_at=now() WHERE id=$1", id)
	case "revise-design":
		if role != "client" || actor != client || !design || status != "review" || approved {
			respond.Error(w, http.StatusForbidden, "Only the assignment's client can return a design for changes.")
			return
		}
		status, note = "designing", "Client requested changes to the design"
		_, err = tx.Exec(ctx, "UPDATE creative_requests SET status=$1,updated_at=now() WHERE id=$2", status, id)
	case "advance":
		if !owns || phase == nil || status == "completed" || (design && !approved) {
			respond.Error(w, http.StatusForbidden, "The current phase owner must complete the phase. Design requires client approval.")
			return
		}
	case "assign":
		if phase == nil || status == "completed" || (!owns && (role != "admin" || roleID != nil)) || owner == nil {
			respond.Error(w, http.StatusForbidden, "Only the role lead or super admin can staff this phase.")
			return
		}
		ids := input.AssigneeIDs
		if len(ids) == 0 && input.AssigneeID != nil {
			ids = []int64{*input.AssigneeID}
		}
		if len(ids) == 0 || len(ids) > 100 {
			respond.BadRequest(w, "Choose one or more qualified team members.")
			return
		}
		var eligible int
		err = tx.QueryRow(ctx, reportsCTE+`SELECT count(*) FROM reports
      WHERE id=ANY($2::bigint[]) AND ($3::bigint IS NULL OR id=$1 OR EXISTS(
        SELECT 1 FROM staff_role_qualifications WHERE user_id=reports.id AND role_id=$3))`, *owner, ids, roleID).Scan(&eligible)
		if err == nil && eligible != len(ids) {
			respond.BadRequest(w, "Select distinct, qualified members in the role lead’s reporting branch.")
			return
		}
		if err == nil {
			_, err = tx.Exec(ctx, "DELETE FROM assignment_collaborators WHERE brief_id=$1", id)
		}
		if err == nil && len(ids) > 1 {
			_, err = tx.Exec(ctx, "INSERT INTO assignment_collaborators(brief_id,user_id) SELECT $1,unnest($2::bigint[])", id, ids[1:])
		}
		if err == nil {
			_, err = tx.Exec(ctx, "UPDATE creative_requests SET assigned_to=$1,updated_at=now() WHERE id=$2", ids[0], id)
		}
		note = "Assignment staffed for the current phase"
	case "progress":
		if phase == nil || status == "completed" || role == "client" ||
			(!owns && role != "admin" && !isAssignee) {
			respond.Error(w, http.StatusForbidden, "Only the current assignee, phase owner or an admin can update progress.")
			return
		}
		if input.Progress == nil || *input.Progress < 0 || *input.Progress > 100 {
			respond.BadRequest(w, "Enter progress from 0 to 100.")
			return
		}
		_, err = tx.Exec(ctx, "UPDATE creative_requests SET progress=$1,updated_at=now() WHERE id=$2", *input.Progress, id)
		note = "Phase progress updated to " + strconv.Itoa(*input.Progress) + "%"
	default:
		respond.BadRequest(w, "Unknown assignment action.")
		return
	}
	if input.Action == "start" || input.Action == "advance" {
		next := int16(1)
		if phase != nil {
			next = *phase + 1
		}
		if next == 6 {
			status, note = "completed", "Delivery completed"
			_, err = tx.Exec(ctx, "UPDATE creative_requests SET status=$1,progress=100,updated_at=now() WHERE id=$2", status, id)
		} else {
			var label string
			var assignee *int64
			err = tx.QueryRow(ctx, `SELECT p.label,u.id FROM assignment_phases p LEFT JOIN users u
				ON u.id=p.owner_id AND u.removed_at IS NULL WHERE p.id=$1 FOR SHARE OF p`, next).Scan(&label, &assignee)
			if err == nil && assignee == nil {
				respond.Error(w, http.StatusConflict, "Set an active owner for the next phase before handing off.")
				return
			}
			if err == nil {
				status = [...]string{"", "working", "designing", "development", "review", "working"}[next]
				note = "Handed off to " + label
				_, err = tx.Exec(ctx, "DELETE FROM assignment_collaborators WHERE brief_id=$1", id)
				if err == nil {
					_, err = tx.Exec(ctx, `UPDATE creative_requests SET phase_id=$1,assigned_to=$2,status=$3,
					progress=0,updated_at=now() WHERE id=$4`, next, assignee, status, id)
				}
			}
		}
	}
	if err == nil {
		_, err = tx.Exec(ctx, "INSERT INTO creative_request_history (creative_request_id,status,changed_by,notes) VALUES ($1,$2,$3,$4)", id, status, actor, note)
	}
	if err == nil {
		err = tx.Commit(ctx)
	}
	if err != nil {
		respond.Internal(w, "Save assignment handoff", err)
		return
	}
	respond.OK(w, map[string]bool{"saved": true})
}

func (c StaffWorkflow) Team(w http.ResponseWriter, r *http.Request) {
	actor, role := staffActor(r)
	if role == "client" {
		respond.Error(w, http.StatusForbidden, "Staff access is required.")
		return
	}
	rows, err := c.DB.Query(r.Context(), reportsCTE+`SELECT id,name,role,staff_title,manager_id,ARRAY(SELECT role_id FROM staff_role_qualifications WHERE user_id=users.id ORDER BY role_id) FROM users WHERE `+staffRoles+`
		AND ($2::boolean OR id IN (SELECT id FROM reports)) ORDER BY name,id`, actor, c.IsSuperAdmin(r))
	if err != nil {
		respond.Internal(w, "Load reporting team", err)
		return
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[staffNode])
	if err != nil {
		respond.Internal(w, "Read reporting team", err)
		return
	}
	respond.OK(w, map[string]any{"staff": items, "can_manage": c.IsSuperAdmin(r)})
}

func (c StaffWorkflow) BriefAccess(param, action string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			actor, role := staffActor(r)
			id, err := strconv.ParseInt(chi.URLParam(r, param), 10, 64)
			if err != nil || id <= 0 {
				respond.BadRequest(w, "Invalid brief.")
				return
			}
			var allowed, managed bool
			err = c.DB.QueryRow(r.Context(), reportsCTE+`SELECT cr.phase_id IS NOT NULL,
				$3='admin' OR ($3='client' AND cr.client_id=$1) OR
				($3 IN ('employee','team') AND (cr.assigned_to IN (SELECT id FROM reports) OR EXISTS (SELECT 1 FROM assignment_collaborators a JOIN reports r ON r.id=a.user_id WHERE a.brief_id=cr.id) OR
				p.owner_id IN (SELECT id FROM reports)))
				FROM creative_requests cr LEFT JOIN assignment_phases p ON p.id=cr.phase_id
				WHERE cr.id=$2`, actor, id, role).Scan(&managed, &allowed)
			if errors.Is(err, pgx.ErrNoRows) || (err == nil && !allowed) {
				respond.NotFound(w, "Brief not found.")
				return
			}
			if err != nil {
				respond.Internal(w, "Check brief access", err)
				return
			}
			if managed && action != "read" {
				respond.Error(w, http.StatusConflict, "Use the assignment workflow to update this brief.")
				return
			}
			if (action == "assign" || action == "delete") && role != "admin" || (action == "progress" && role == "client") {
				respond.Error(w, http.StatusForbidden, "You cannot make this change.")
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}
