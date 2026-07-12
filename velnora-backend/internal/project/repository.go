package project

import (
    "context"
    "fmt"

    "github.com/jackc/pgx/v5/pgxpool"
)

// Repository provides DB access for projects and tasks.
type Repository struct{
    pool *pgxpool.Pool
}

// NewRepository creates a new project repository.
func NewRepository(pool *pgxpool.Pool) *Repository {
    return &Repository{pool: pool}
}

// CreateProject inserts a new project.
func (r *Repository) CreateProject(ctx context.Context, p *Project) error {
    row := r.pool.QueryRow(ctx, `
        INSERT INTO projects (client_id, name, phase, status)
        VALUES (NULLIF($1,0), $2, $3, $4)
        RETURNING id, created_at
    `, p.ClientID, p.Name, p.Phase, p.Status)
    if err := row.Scan(&p.ID, &p.CreatedAt); err != nil {
        return fmt.Errorf("insert project: %w", err)
    }
    return nil
}

// GetProject returns a project by id.
func (r *Repository) GetProject(ctx context.Context, id int64) (*Project, error) {
    p := &Project{}
    row := r.pool.QueryRow(ctx, `SELECT id, client_id, name, phase, status, created_at FROM projects WHERE id = $1`, id)
    if err := row.Scan(&p.ID, &p.ClientID, &p.Name, &p.Phase, &p.Status, &p.CreatedAt); err != nil {
        return nil, fmt.Errorf("get project: %w", err)
    }
    return p, nil
}

// ListProjects returns all projects.
func (r *Repository) ListProjects(ctx context.Context) ([]*Project, error) {
    rows, err := r.pool.Query(ctx, `SELECT id, client_id, name, phase, status, created_at FROM projects ORDER BY created_at DESC`)
    if err != nil {
        return nil, fmt.Errorf("query projects: %w", err)
    }
    defer rows.Close()
    var out []*Project
    for rows.Next() {
        p := &Project{}
        if err := rows.Scan(&p.ID, &p.ClientID, &p.Name, &p.Phase, &p.Status, &p.CreatedAt); err != nil {
            return nil, fmt.Errorf("scan project: %w", err)
        }
        out = append(out, p)
    }
    return out, nil
}

// AddTask inserts a new task for a project.
func (r *Repository) AddTask(ctx context.Context, t *Task) error {
    row := r.pool.QueryRow(ctx, `
        INSERT INTO tasks (project_id, title, status, assignee_id, due_date)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, created_at
    `, t.ProjectID, t.Title, t.Status, t.AssigneeID, t.DueDate)
    if err := row.Scan(&t.ID, &t.CreatedAt); err != nil {
        return fmt.Errorf("insert task: %w", err)
    }
    return nil
}

// UpdateTaskStatus updates a task's status.
func (r *Repository) UpdateTaskStatus(ctx context.Context, id int64, status string) error {
    if _, err := r.pool.Exec(ctx, `UPDATE tasks SET status = $1 WHERE id = $2`, status, id); err != nil {
        return fmt.Errorf("update task status: %w", err)
    }
    return nil
}

// CreateClientBrief inserts a new client brief.
func (r *Repository) CreateClientBrief(ctx context.Context, cb *ClientBrief) error {
    row := r.pool.QueryRow(ctx, `
        INSERT INTO client_briefs (project_id, discovery_notes, competitor_analysis, audience_profile, positioning_statement)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, created_at
    `, cb.ProjectID, cb.DiscoveryNotes, cb.CompetitorAnalysis, cb.AudienceProfile, cb.PositioningStatement)
    if err := row.Scan(&cb.ID, &cb.CreatedAt); err != nil {
        return fmt.Errorf("insert client brief: %w", err)
    }
    return nil
}

// GetClientBrief returns the latest client brief for a project.
func (r *Repository) GetClientBrief(ctx context.Context, projectID int64) (*ClientBrief, error) {
    cb := &ClientBrief{}
    row := r.pool.QueryRow(ctx, `
        SELECT id, project_id, discovery_notes, competitor_analysis, audience_profile, positioning_statement, created_at
        FROM client_briefs WHERE project_id = $1 ORDER BY created_at DESC LIMIT 1
    `, projectID)
    if err := row.Scan(&cb.ID, &cb.ProjectID, &cb.DiscoveryNotes, &cb.CompetitorAnalysis, &cb.AudienceProfile, &cb.PositioningStatement, &cb.CreatedAt); err != nil {
        return nil, fmt.Errorf("get client brief: %w", err)
    }
    return cb, nil
}

// AddProjectKPI inserts a new campaign metric target.
func (r *Repository) AddProjectKPI(ctx context.Context, k *ProjectKPI) error {
    row := r.pool.QueryRow(ctx, `
        INSERT INTO project_kpis (project_id, name, target_value, current_value, unit)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, updated_at
    `, k.ProjectID, k.Name, k.TargetValue, k.CurrentValue, k.Unit)
    if err := row.Scan(&k.ID, &k.UpdatedAt); err != nil {
        return fmt.Errorf("insert project kpi: %w", err)
    }
    return nil
}

// UpdateProjectKPIValue updates the current progress of a KPI.
func (r *Repository) UpdateProjectKPIValue(ctx context.Context, id int64, currentValue float64) error {
    if _, err := r.pool.Exec(ctx, `
        UPDATE project_kpis SET current_value = $1, updated_at = NOW() WHERE id = $2
    `, currentValue, id); err != nil {
        return fmt.Errorf("update project kpi value: %w", err)
    }
    return nil
}

// GetProjectKPIs retrieves all KPIs for a project.
func (r *Repository) GetProjectKPIs(ctx context.Context, projectID int64) ([]*ProjectKPI, error) {
    rows, err := r.pool.Query(ctx, `
        SELECT id, project_id, name, target_value, current_value, unit, updated_at
        FROM project_kpis WHERE project_id = $1 ORDER BY id ASC
    `, projectID)
    if err != nil {
        return nil, fmt.Errorf("query project kpis: %w", err)
    }
    defer rows.Close()
    var out []*ProjectKPI
    for rows.Next() {
        k := &ProjectKPI{}
        if err := rows.Scan(&k.ID, &k.ProjectID, &k.Name, &k.TargetValue, &k.CurrentValue, &k.Unit, &k.UpdatedAt); err != nil {
            return nil, fmt.Errorf("scan project kpi: %w", err)
        }
        out = append(out, k)
    }
    return out, nil
}

// AddMeetingNote logs a new meeting.
func (r *Repository) AddMeetingNote(ctx context.Context, mn *MeetingNote) error {
    row := r.pool.QueryRow(ctx, `
        INSERT INTO meeting_notes (project_id, title, summary, action_items, scheduled_at)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, created_at
    `, mn.ProjectID, mn.Title, mn.Summary, mn.ActionItems, mn.ScheduledAt)
    if err := row.Scan(&mn.ID, &mn.CreatedAt); err != nil {
        return fmt.Errorf("insert meeting note: %w", err)
    }
    return nil
}

// GetMeetingNotes lists all meetings for a project.
func (r *Repository) GetMeetingNotes(ctx context.Context, projectID int64) ([]*MeetingNote, error) {
    rows, err := r.pool.Query(ctx, `
        SELECT id, project_id, title, summary, action_items, scheduled_at, created_at
        FROM meeting_notes WHERE project_id = $1 ORDER BY scheduled_at DESC
    `, projectID)
    if err != nil {
        return nil, fmt.Errorf("query meeting notes: %w", err)
    }
    defer rows.Close()
    var out []*MeetingNote
    for rows.Next() {
        mn := &MeetingNote{}
        if err := rows.Scan(&mn.ID, &mn.ProjectID, &mn.Title, &mn.Summary, &mn.ActionItems, &mn.ScheduledAt, &mn.CreatedAt); err != nil {
            return nil, fmt.Errorf("scan meeting note: %w", err)
        }
        out = append(out, mn)
    }
    return out, nil
}

