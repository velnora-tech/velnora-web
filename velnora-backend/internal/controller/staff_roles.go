package controller

import (
	"encoding/json"
	"net/http"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/velnora/velnora-backend/internal/platform/respond"
)

type businessRole struct {
	ID     int64  `json:"id"`
	Title  string `json:"title"`
	LeadID *int64 `json:"lead_id"`
}

func (c StaffWorkflow) roleCatalog(r *http.Request) ([]businessRole, error) {
	rows, err := c.DB.Query(r.Context(), "SELECT id,title,lead_id FROM staff_roles ORDER BY id")
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[businessRole])
}

func (c StaffWorkflow) Roles(w http.ResponseWriter, r *http.Request) {
	roles, err := c.roleCatalog(r)
	if err != nil {
		respond.Internal(w, "Load role catalog", err)
		return
	}
	if !c.IsSuperAdmin(r) {
		for i := range roles {
			roles[i].LeadID = nil
		}
	}
	respond.OK(w, roles)
}

const eligibleTeamMember = `u.role IN ('employee','team') AND u.removed_at IS NULL
	AND (u.manager_id IS NULL OR u.manager_id=$1)
	AND EXISTS (SELECT 1 FROM staff_role_qualifications q JOIN staff_roles r ON r.id=q.role_id
		WHERE q.user_id=u.id AND r.lead_id=$1)`

const managerChain = `WITH RECURSIVE managers AS (
	SELECT id, manager_id FROM users WHERE id=$1
	UNION SELECT u.id,u.manager_id FROM users u JOIN managers m ON u.id=m.manager_id
) `

func (c StaffWorkflow) myTeamStructure(w http.ResponseWriter, r *http.Request, actor int64) {
	ctx := r.Context()
	rows, err := c.DB.Query(ctx, managerChain+`SELECT u.id,u.name,u.role,u.staff_title,
		CASE WHEN u.manager_id=$1 THEN u.manager_id END,
		ARRAY(SELECT q.role_id FROM staff_role_qualifications q JOIN staff_roles r ON r.id=q.role_id WHERE q.user_id=u.id AND r.lead_id=$1)
		FROM users u WHERE ($1>0 AND u.id=$1 AND u.removed_at IS NULL)
		OR ($1>0 AND u.id NOT IN (SELECT id FROM managers) AND `+eligibleTeamMember+`)
		ORDER BY u.name,u.id`, actor)
	if err != nil {
		respond.Internal(w, "Load team selection", err)
		return
	}
	staff, err := pgx.CollectRows(rows, pgx.RowToStructByPos[staffNode])
	if err != nil {
		respond.Internal(w, "Read team selection", err)
		return
	}
	rows, err = c.DB.Query(ctx, "SELECT id,title,lead_id FROM staff_roles WHERE lead_id=$1 AND $1>0 ORDER BY id", actor)
	if err != nil {
		respond.Internal(w, "Load roles you lead", err)
		return
	}
	roles, err := pgx.CollectRows(rows, pgx.RowToStructByPos[businessRole])
	if err != nil {
		respond.Internal(w, "Read roles you lead", err)
		return
	}
	respond.OK(w, map[string]any{"roles": roles, "staff": staff, "phases": []assignmentPhase{}, "can_manage": false, "viewer_id": actor})
}

func (c StaffWorkflow) SaveMyTeam(w http.ResponseWriter, r *http.Request) {
	actor, role := staffActor(r)
	if actor <= 0 || role != "admin" {
		respond.Error(w, http.StatusForbidden, "Use your assigned role lead account.")
		return
	}
	var input struct {
		EmployeeIDs []int64 `json:"employee_ids"`
	}
	if json.NewDecoder(http.MaxBytesReader(w, r.Body, 8192)).Decode(&input) != nil ||
		input.EmployeeIDs == nil || len(input.EmployeeIDs) > 100 {
		respond.BadRequest(w, "Select up to 100 employees.")
		return
	}
	ctx := r.Context()
	tx, err := c.DB.Begin(ctx)
	if err != nil {
		respond.Internal(w, "Begin team update", err)
		return
	}
	defer tx.Rollback(ctx)
	if _, err = tx.Exec(ctx, lockWorkflowConfig); err != nil {
		respond.Internal(w, "Lock workflow configuration", err)
		return
	}
	if _, err = tx.Exec(ctx, "LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE"); err != nil {
		respond.Internal(w, "Lock reporting lines", err)
		return
	}
	var leads bool
	if err = tx.QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM staff_roles WHERE lead_id=$1)", actor).Scan(&leads); err != nil {
		respond.Internal(w, "Check role lead", err)
		return
	}
	if !leads {
		respond.Error(w, http.StatusForbidden, "The super admin must appoint you as a role lead first.")
		return
	}
	var count int
	err = tx.QueryRow(ctx, managerChain+`SELECT count(*) FROM users u WHERE u.id=ANY($2::bigint[])
	AND u.id NOT IN (SELECT id FROM managers) AND `+eligibleTeamMember, actor, input.EmployeeIDs).Scan(&count)
	if err != nil {
		respond.Internal(w, "Validate team selection", err)
		return
	}
	if count != len(input.EmployeeIDs) {
		respond.BadRequest(w, "Choose qualified employees who are available or already report to you.")
		return
	}
	_, err = tx.Exec(ctx, `UPDATE users u SET manager_id=CASE WHEN u.id=ANY($2::bigint[]) THEN $1 ELSE NULL END
		WHERE (u.id=ANY($2::bigint[]) OR u.manager_id=$1) AND `+eligibleTeamMember, actor, input.EmployeeIDs)
	if err == nil {
		err = tx.Commit(ctx)
	}
	if err != nil {
		respond.Internal(w, "Save reporting team", err)
		return
	}
	respond.OK(w, map[string]bool{"saved": true})
}

func (c StaffWorkflow) SaveRole(w http.ResponseWriter, r *http.Request) {
	var role businessRole
	if json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&role) != nil {
		respond.BadRequest(w, "Enter a role title and select a lead.")
		return
	}
	role.Title = strings.TrimSpace(role.Title)
	if role.Title == "" || len(role.Title) > 160 || role.ID < 0 {
		respond.BadRequest(w, "Enter a role title of up to 160 characters.")
		return
	}
	ctx := r.Context()
	tx, err := c.DB.Begin(ctx)
	if err != nil {
		respond.Internal(w, "Begin role update", err)
		return
	}
	defer tx.Rollback(ctx)
	if _, err = tx.Exec(ctx, lockWorkflowConfig); err != nil {
		respond.Internal(w, "Lock role configuration", err)
		return
	}
	if role.LeadID != nil {
		var valid bool
		err = tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM users WHERE id=$1 AND role IN ('admin','employee','team') AND removed_at IS NULL)", *role.LeadID).Scan(&valid)
		if err != nil {
			respond.Internal(w, "Validate role lead", err)
			return
		}
		if !valid {
			respond.BadRequest(w, "Choose an active staff member as role lead.")
			return
		}
	}
	var exists, unique bool
	err = tx.QueryRow(ctx, `SELECT ($1=0 OR EXISTS(SELECT 1 FROM staff_roles WHERE id=$1)),
   NOT EXISTS(SELECT 1 FROM staff_roles WHERE lower(title)=lower($2) AND id<>$1)`, role.ID, role.Title).Scan(&exists, &unique)
	if err != nil {
		respond.Internal(w, "Validate role", err)
		return
	}
	if !exists || !unique {
		respond.BadRequest(w, "Choose an existing role and a unique title.")
		return
	}
	if role.ID == 0 {
		err = tx.QueryRow(ctx, "INSERT INTO staff_roles(title,lead_id) VALUES($1,$2) RETURNING id", role.Title, role.LeadID).Scan(&role.ID)
	} else {
		var hasWork bool
		err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM creative_requests cr JOIN assignment_phases p ON p.id=cr.phase_id WHERE p.role_id=$1 AND cr.status<>'completed')`, role.ID).Scan(&hasWork)
		if err == nil && hasWork && role.LeadID == nil {
			respond.BadRequest(w, "A role with active work needs a lead.")
			return
		}
		if err == nil {
			_, err = tx.Exec(ctx, `WITH changed AS (
    UPDATE assignment_phases SET owner_id=$2 WHERE role_id=$1 AND owner_id IS DISTINCT FROM $2 RETURNING id
   ), reassigned AS (
    UPDATE creative_requests SET assigned_to=$2,updated_at=now() WHERE phase_id IN (SELECT id FROM changed) AND status<>'completed' RETURNING id
   ) DELETE FROM assignment_collaborators WHERE brief_id IN (SELECT id FROM reassigned)`, role.ID, role.LeadID)
		}
		if err == nil {
			_, err = tx.Exec(ctx, `UPDATE users SET staff_title=$1 WHERE staff_title=(SELECT title FROM staff_roles WHERE id=$2)`, role.Title, role.ID)
		}
		if err == nil {
			_, err = tx.Exec(ctx, `UPDATE website_profiles SET role=$1 WHERE kind='team' AND role=(SELECT title FROM staff_roles WHERE id=$2)`, role.Title, role.ID)
		}
		if err == nil {
			_, err = tx.Exec(ctx, "UPDATE staff_roles SET title=$1,lead_id=$2 WHERE id=$3", role.Title, role.LeadID, role.ID)
		}
	}
	if err == nil {
		err = tx.Commit(ctx)
	}
	if err != nil {
		respond.Internal(w, "Save role", err)
		return
	}
	respond.OK(w, role)
}
