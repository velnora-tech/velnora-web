package repository

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/velnora/velnora-backend/internal/domain"
)

// ProjectRepo implements domain.ProjectRepository using PostgreSQL.
type ProjectRepo struct{ pool *pgxpool.Pool }

func NewProjectRepo(pool *pgxpool.Pool) *ProjectRepo { return &ProjectRepo{pool: pool} }

func (r *ProjectRepo) CreateProject(ctx context.Context, p *domain.Project) error {
	return workflowWrite(ctx, r.pool, func(db workflowDB) error {
		return db.QueryRow(ctx, `
		INSERT INTO projects (client_id, name, phase, status, budget, requirements, delivery_date, assigned_to, verification_phase)
		VALUES (NULLIF($1,0), $2, $3, $4, $5, $6, $7, NULLIF($8,0), $9)
		RETURNING id, created_at
	`, p.ClientID, p.Name, p.Phase, p.Status, p.Budget, p.Requirements, p.DeliveryDate, p.AssignedTo, p.VerificationPhase).
			Scan(&p.ID, &p.CreatedAt)
	})
}

func (r *ProjectRepo) DeleteProject(ctx context.Context, id int64) (bool, error) {
	result, err := r.pool.Exec(ctx, "DELETE FROM projects WHERE id = $1", id)
	return err == nil && result.RowsAffected() != 0, err
}

func (r *ProjectRepo) GetProject(ctx context.Context, id int64) (*domain.Project, error) {
	p := &domain.Project{}
	err := r.pool.QueryRow(ctx, `
		SELECT id, client_id, name, phase, status, COALESCE(budget,''), COALESCE(requirements,''), delivery_date, assigned_to, verification_phase, created_at
		FROM projects WHERE id = $1
	`, id).Scan(&p.ID, &p.ClientID, &p.Name, &p.Phase, &p.Status, &p.Budget, &p.Requirements, &p.DeliveryDate, &p.AssignedTo, &p.VerificationPhase, &p.CreatedAt)
	if err != nil {
		return nil, fmt.Errorf("get project: %w", err)
	}
	return p, nil
}

func (r *ProjectRepo) ListProjects(ctx context.Context) ([]*domain.Project, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, client_id, name, phase, status, COALESCE(budget,''), COALESCE(requirements,''), delivery_date, assigned_to, verification_phase, created_at
		FROM projects ORDER BY created_at DESC
	`)
	if err != nil {
		return nil, fmt.Errorf("list projects: %w", err)
	}
	defer rows.Close()
	var out []*domain.Project
	for rows.Next() {
		p := &domain.Project{}
		if err := rows.Scan(&p.ID, &p.ClientID, &p.Name, &p.Phase, &p.Status, &p.Budget, &p.Requirements, &p.DeliveryDate, &p.AssignedTo, &p.VerificationPhase, &p.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan project: %w", err)
		}
		out = append(out, p)
	}
	return out, nil
}

func (r *ProjectRepo) AddTask(ctx context.Context, t *domain.Task) error {
	return workflowWrite(ctx, r.pool, func(db workflowDB) error {
		return db.QueryRow(ctx, `
		INSERT INTO tasks (project_id, title, status, assignee_id, due_date)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id, created_at
	`, t.ProjectID, t.Title, t.Status, t.AssigneeID, t.DueDate).Scan(&t.ID, &t.CreatedAt)
	})
}

func (r *ProjectRepo) ListTasks(ctx context.Context, projectID int64) ([]*domain.Task, error) {
	rows, err := r.pool.Query(ctx, `SELECT id, project_id, title, status, assignee_id, due_date, created_at
		FROM tasks WHERE project_id = $1 ORDER BY id`, projectID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	tasks := make([]*domain.Task, 0)
	for rows.Next() {
		task := &domain.Task{}
		if err := rows.Scan(&task.ID, &task.ProjectID, &task.Title, &task.Status, &task.AssigneeID, &task.DueDate, &task.CreatedAt); err != nil {
			return nil, err
		}
		tasks = append(tasks, task)
	}
	return tasks, rows.Err()
}

func (r *ProjectRepo) UpdateTaskStatus(ctx context.Context, id int64, status string) error {
	return workflowExec(ctx, r.pool, `UPDATE tasks SET status = $1 WHERE id = $2`, status, id)
}

func (r *ProjectRepo) CreateClientBrief(ctx context.Context, cb *domain.ClientBrief) error {
	return r.pool.QueryRow(ctx, `
		INSERT INTO client_briefs (project_id, discovery_notes, competitor_analysis, audience_profile, positioning_statement)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id, created_at
	`, cb.ProjectID, cb.DiscoveryNotes, cb.CompetitorAnalysis, cb.AudienceProfile, cb.PositioningStatement).
		Scan(&cb.ID, &cb.CreatedAt)
}

func (r *ProjectRepo) GetClientBrief(ctx context.Context, projectID int64) (*domain.ClientBrief, error) {
	cb := &domain.ClientBrief{}
	err := r.pool.QueryRow(ctx, `
		SELECT id, project_id, discovery_notes, competitor_analysis, audience_profile, positioning_statement, created_at
		FROM client_briefs WHERE project_id = $1 ORDER BY created_at DESC LIMIT 1
	`, projectID).Scan(&cb.ID, &cb.ProjectID, &cb.DiscoveryNotes, &cb.CompetitorAnalysis, &cb.AudienceProfile, &cb.PositioningStatement, &cb.CreatedAt)
	if err != nil {
		return nil, fmt.Errorf("get client brief: %w", err)
	}
	return cb, nil
}

func (r *ProjectRepo) AddProjectKPI(ctx context.Context, k *domain.ProjectKPI) error {
	return r.pool.QueryRow(ctx, `
		INSERT INTO project_kpis (project_id, name, target_value, current_value, unit)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id, updated_at
	`, k.ProjectID, k.Name, k.TargetValue, k.CurrentValue, k.Unit).Scan(&k.ID, &k.UpdatedAt)
}

func (r *ProjectRepo) UpdateProjectKPIValue(ctx context.Context, id int64, val float64) error {
	_, err := r.pool.Exec(ctx, `
		UPDATE project_kpis SET current_value = $1, updated_at = NOW() WHERE id = $2
	`, val, id)
	return err
}

func (r *ProjectRepo) GetProjectKPIs(ctx context.Context, projectID int64) ([]*domain.ProjectKPI, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, project_id, name, target_value, current_value, unit, updated_at
		FROM project_kpis WHERE project_id = $1 ORDER BY id ASC
	`, projectID)
	if err != nil {
		return nil, fmt.Errorf("list kpis: %w", err)
	}
	defer rows.Close()
	out := make([]*domain.ProjectKPI, 0)
	for rows.Next() {
		k := &domain.ProjectKPI{}
		if err := rows.Scan(&k.ID, &k.ProjectID, &k.Name, &k.TargetValue, &k.CurrentValue, &k.Unit, &k.UpdatedAt); err != nil {
			return nil, fmt.Errorf("scan kpi: %w", err)
		}
		out = append(out, k)
	}
	return out, rows.Err()
}

func (r *ProjectRepo) AddMeetingNote(ctx context.Context, mn *domain.MeetingNote) error {
	return r.pool.QueryRow(ctx, `
		INSERT INTO meeting_notes (project_id, title, summary, action_items, scheduled_at)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id, created_at
	`, mn.ProjectID, mn.Title, mn.Summary, mn.ActionItems, mn.ScheduledAt).Scan(&mn.ID, &mn.CreatedAt)
}

func (r *ProjectRepo) GetMeetingNotes(ctx context.Context, projectID int64) ([]*domain.MeetingNote, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, project_id, title, summary, action_items, scheduled_at, created_at
		FROM meeting_notes WHERE project_id = $1 ORDER BY scheduled_at DESC
	`, projectID)
	if err != nil {
		return nil, fmt.Errorf("list meeting notes: %w", err)
	}
	defer rows.Close()
	var out []*domain.MeetingNote
	for rows.Next() {
		mn := &domain.MeetingNote{}
		if err := rows.Scan(&mn.ID, &mn.ProjectID, &mn.Title, &mn.Summary, &mn.ActionItems, &mn.ScheduledAt, &mn.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan meeting note: %w", err)
		}
		out = append(out, mn)
	}
	return out, nil
}

func (r *ProjectRepo) UpdateProject(ctx context.Context, p *domain.Project) error {
	return workflowExec(ctx, r.pool, `
		UPDATE projects 
		SET client_id = NULLIF($1,0), name = $2, phase = $3, status = $4, budget = $5, requirements = $6, delivery_date = $7, assigned_to = NULLIF($8,0), verification_phase = $9
		WHERE id = $10
	`, p.ClientID, p.Name, p.Phase, p.Status, p.Budget, p.Requirements, p.DeliveryDate, p.AssignedTo, p.VerificationPhase, p.ID)
}

// Compile-time check: ProjectRepo must satisfy the interface.
var _ domain.ProjectRepository = (*ProjectRepo)(nil)

// Ensure time import is used
var _ = time.Now
