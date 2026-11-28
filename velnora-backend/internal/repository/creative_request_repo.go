package repository

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/velnora/velnora-backend/internal/domain"
)

type CreativeRequestRepo struct {
	pool *pgxpool.Pool
}

func NewCreativeRequestRepo(pool *pgxpool.Pool) *CreativeRequestRepo {
	return &CreativeRequestRepo{pool: pool}
}

func (r *CreativeRequestRepo) CreateRequest(ctx context.Context, req *domain.CreativeRequest) error {
	err := workflowWrite(ctx, r.pool, func(db workflowDB) error {
		return db.QueryRow(ctx, `
		INSERT INTO creative_requests (
			client_id, project_id, title, description, service_type, priority, deadline, 
			target_audience, platform, dimensions, reference_links, expected_deliverables, brand_guidelines, status
		)
		VALUES ($1, NULLIF($2, 0), $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
		RETURNING id, created_at, updated_at, status, phase_id, assigned_to
	`, req.ClientID, req.ProjectID, req.Title, req.Description, req.ServiceType, req.Priority, req.Deadline,
			req.TargetAudience, req.Platform, req.Dimensions, req.ReferenceLinks, req.ExpectedDeliverables, req.BrandGuidelines, req.Status,
		).Scan(&req.ID, &req.CreatedAt, &req.UpdatedAt, &req.Status, &req.PhaseID, &req.AssignedTo)
	})
	if err != nil {
		return fmt.Errorf("insert creative request: %w", err)
	}
	return nil
}

func (r *CreativeRequestRepo) AddReference(ctx context.Context, ref *domain.CreativeRequestReference) error {
	err := r.pool.QueryRow(ctx, `
		INSERT INTO creative_request_references (creative_request_id, s3_key, filename)
		VALUES ($1, $2, $3)
		RETURNING id, created_at
	`, ref.CreativeRequestID, ref.S3Key, ref.Filename).Scan(&ref.ID, &ref.CreatedAt)
	if err != nil {
		return fmt.Errorf("insert reference: %w", err)
	}
	return nil
}

func (r *CreativeRequestRepo) GetRequest(ctx context.Context, id int64) (*domain.CreativeRequest, error) {
	req := &domain.CreativeRequest{}
	var desc, target, platform, dims, refLinks, deliverables, guidelines *string
	err := r.pool.QueryRow(ctx, `
		SELECT cr.id, cr.client_id, cr.project_id, cr.title, cr.description, cr.service_type, cr.priority, cr.deadline,
		       cr.target_audience, cr.platform, cr.dimensions, cr.reference_links, cr.expected_deliverables, cr.brand_guidelines,
		       cr.status, cr.assigned_to, COALESCE(cr.progress, 0), cr.expected_delivery, cr.created_at, cr.updated_at,
		       COALESCE(u.name, ''), COALESCE(p.name, ''), cr.phase_id
		FROM creative_requests cr
		LEFT JOIN users u ON cr.assigned_to = u.id
		LEFT JOIN projects p ON cr.project_id = p.id
		WHERE cr.id = $1
	`, id).Scan(&req.ID, &req.ClientID, &req.ProjectID, &req.Title, &desc, &req.ServiceType, &req.Priority, &req.Deadline,
		&target, &platform, &dims, &refLinks, &deliverables, &guidelines, &req.Status, &req.AssignedTo, &req.Progress,
		&req.ExpectedDelivery, &req.CreatedAt, &req.UpdatedAt, &req.AssignedName, &req.ProjectName, &req.PhaseID)
	if err != nil {
		return nil, fmt.Errorf("select creative request: %w", err)
	}

	if desc != nil {
		req.Description = *desc
	}
	if target != nil {
		req.TargetAudience = *target
	}
	if platform != nil {
		req.Platform = *platform
	}
	if dims != nil {
		req.Dimensions = *dims
	}
	if refLinks != nil {
		req.ReferenceLinks = *refLinks
	}
	if deliverables != nil {
		req.ExpectedDeliverables = *deliverables
	}
	if guidelines != nil {
		req.BrandGuidelines = *guidelines
	}

	// Fetch References
	rows, err := r.pool.Query(ctx, `
		SELECT id, creative_request_id, s3_key, filename, created_at
		FROM creative_request_references
		WHERE creative_request_id = $1
	`, id)
	if err == nil {
		defer rows.Close()
		for rows.Next() {
			ref := &domain.CreativeRequestReference{}
			if err := rows.Scan(&ref.ID, &ref.CreativeRequestID, &ref.S3Key, &ref.Filename, &ref.CreatedAt); err == nil {
				req.References = append(req.References, ref)
			}
		}
	}

	return req, nil
}

func (r *CreativeRequestRepo) ListRequests(ctx context.Context, filter *domain.CreativeRequestFilter) ([]*domain.CreativeRequest, int, error) {
	baseQuery := `
		SELECT cr.id, cr.client_id, cr.project_id, cr.title, cr.description, cr.service_type, cr.priority, cr.deadline,
		       cr.target_audience, cr.platform, cr.dimensions, cr.reference_links, cr.expected_deliverables, cr.brand_guidelines,
		       cr.status, cr.assigned_to, COALESCE(cr.progress, 0), cr.expected_delivery, cr.created_at, cr.updated_at,
		       COALESCE(u.name, ''), COALESCE(p.name, ''), cr.phase_id
		FROM creative_requests cr
		LEFT JOIN users u ON cr.assigned_to = u.id
		LEFT JOIN projects p ON cr.project_id = p.id
		WHERE 1=1
	`
	countQuery := `
		SELECT COUNT(*) FROM creative_requests cr WHERE 1=1
	`

	var whereClauses []string
	var args []any

	if filter.StaffViewerID != nil {
		viewer := len(args) + 1
		whereClauses = append(whereClauses, fmt.Sprintf(`(cr.assigned_to=$%[1]d OR (cr.phase_id IS NOT NULL AND EXISTS (
			WITH RECURSIVE reports AS (
				SELECT id FROM users WHERE id=$%[1]d AND removed_at IS NULL
				UNION SELECT u.id FROM users u JOIN reports r ON u.manager_id=r.id WHERE u.removed_at IS NULL
			)
			SELECT 1 FROM reports WHERE id=cr.assigned_to OR EXISTS (SELECT 1 FROM assignment_collaborators WHERE brief_id=cr.id AND user_id=reports.id) OR id=(SELECT owner_id FROM assignment_phases WHERE id=cr.phase_id)
		)))`, viewer))
		args = append(args, *filter.StaffViewerID)
	}

	if filter.ClientID != nil && *filter.ClientID > 0 {
		whereClauses = append(whereClauses, fmt.Sprintf("cr.client_id = $%d", len(args)+1))
		args = append(args, *filter.ClientID)
	}

	if filter.ProjectID != nil && *filter.ProjectID > 0 {
		whereClauses = append(whereClauses, fmt.Sprintf("cr.project_id = $%d", len(args)+1))
		args = append(args, *filter.ProjectID)
	}

	if filter.AssignedTo != nil && *filter.AssignedTo > 0 {
		whereClauses = append(whereClauses, fmt.Sprintf("cr.assigned_to = $%d", len(args)+1))
		args = append(args, *filter.AssignedTo)
	}

	if filter.Status != "" {
		whereClauses = append(whereClauses, fmt.Sprintf("cr.status = $%d", len(args)+1))
		args = append(args, filter.Status)
	}

	if len(whereClauses) > 0 {
		whereStr := " AND " + strings.Join(whereClauses, " AND ")
		baseQuery += whereStr
		countQuery += whereStr
	}

	// Count Total
	var total int
	err := r.pool.QueryRow(ctx, countQuery, args...).Scan(&total)
	if err != nil {
		return nil, 0, fmt.Errorf("count creative requests: %w", err)
	}

	baseQuery += " ORDER BY cr.created_at DESC"

	// Pagination
	if filter.Limit > 0 {
		baseQuery += fmt.Sprintf(" LIMIT $%d", len(args)+1)
		args = append(args, filter.Limit)
	}
	if filter.Offset > 0 {
		baseQuery += fmt.Sprintf(" OFFSET $%d", len(args)+1)
		args = append(args, filter.Offset)
	}

	rows, err := r.pool.Query(ctx, baseQuery, args...)
	if err != nil {
		return nil, 0, fmt.Errorf("query creative requests: %w", err)
	}
	defer rows.Close()

	var reqs []*domain.CreativeRequest
	for rows.Next() {
		req := &domain.CreativeRequest{}
		var desc, target, platform, dims, refLinks, deliverables, guidelines *string
		err := rows.Scan(&req.ID, &req.ClientID, &req.ProjectID, &req.Title, &desc, &req.ServiceType, &req.Priority, &req.Deadline,
			&target, &platform, &dims, &refLinks, &deliverables, &guidelines, &req.Status, &req.AssignedTo, &req.Progress,
			&req.ExpectedDelivery, &req.CreatedAt, &req.UpdatedAt, &req.AssignedName, &req.ProjectName, &req.PhaseID)
		if err != nil {
			return nil, 0, fmt.Errorf("scan creative request row: %w", err)
		}
		if desc != nil {
			req.Description = *desc
		}
		if target != nil {
			req.TargetAudience = *target
		}
		if platform != nil {
			req.Platform = *platform
		}
		if dims != nil {
			req.Dimensions = *dims
		}
		if refLinks != nil {
			req.ReferenceLinks = *refLinks
		}
		if deliverables != nil {
			req.ExpectedDeliverables = *deliverables
		}
		if guidelines != nil {
			req.BrandGuidelines = *guidelines
		}

		reqs = append(reqs, req)
	}

	return reqs, total, nil
}

func (r *CreativeRequestRepo) UpdateRequestStatus(ctx context.Context, id int64, status string) error {
	return workflowExec(ctx, r.pool, `
		UPDATE creative_requests SET status = $1, updated_at = now() WHERE id = $2 AND phase_id IS NULL
	`, status, id)
}

func (r *CreativeRequestRepo) UpdateRequestProgress(ctx context.Context, id int64, progress int) error {
	return workflowExec(ctx, r.pool, `
		UPDATE creative_requests SET progress = $1, updated_at = now() WHERE id = $2 AND phase_id IS NULL
	`, progress, id)
}

func (r *CreativeRequestRepo) UpdateRequestAssignee(ctx context.Context, id int64, assignedTo *int64) error {
	return workflowExec(ctx, r.pool, `
		UPDATE creative_requests SET assigned_to = $1, updated_at = now() WHERE id = $2 AND phase_id IS NULL
	`, assignedTo, id)
}

func (r *CreativeRequestRepo) UpdateRequestExpectedDelivery(ctx context.Context, id int64, deliveryDate *time.Time) error {
	return workflowExec(ctx, r.pool, `
		UPDATE creative_requests SET expected_delivery = $1, updated_at = now() WHERE id = $2
	`, deliveryDate, id)
}

func (r *CreativeRequestRepo) AddHistoryEntry(ctx context.Context, entry *domain.CreativeRequestHistory) error {
	err := r.pool.QueryRow(ctx, `
		INSERT INTO creative_request_history (creative_request_id, status, changed_by, notes)
		VALUES ($1, $2, $3, $4)
		RETURNING id, created_at
	`, entry.CreativeRequestID, entry.Status, entry.ChangedBy, entry.Notes).Scan(&entry.ID, &entry.CreatedAt)
	return err
}

func (r *CreativeRequestRepo) GetHistory(ctx context.Context, requestID int64) ([]*domain.CreativeRequestHistory, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT crh.id, crh.creative_request_id, crh.status, crh.changed_by, COALESCE(u.name, ''), COALESCE(crh.notes, ''), crh.created_at
		FROM creative_request_history crh
		LEFT JOIN users u ON crh.changed_by = u.id
		WHERE crh.creative_request_id = $1
		ORDER BY crh.created_at ASC
	`, requestID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var history []*domain.CreativeRequestHistory
	for rows.Next() {
		entry := &domain.CreativeRequestHistory{}
		if err := rows.Scan(&entry.ID, &entry.CreativeRequestID, &entry.Status, &entry.ChangedBy, &entry.ChangedByName, &entry.Notes, &entry.CreatedAt); err != nil {
			return nil, err
		}
		history = append(history, entry)
	}
	return history, nil
}

func (r *CreativeRequestRepo) DeleteRequest(ctx context.Context, id int64) error {
	return workflowExec(ctx, r.pool, `DELETE FROM creative_requests WHERE id = $1 AND phase_id IS NULL`, id)
}

var _ domain.CreativeRequestRepository = (*CreativeRequestRepo)(nil)
