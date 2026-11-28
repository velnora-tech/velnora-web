package service

import (
	"context"
	"fmt"
	"time"

	"github.com/velnora/velnora-backend/internal/domain"
)

type CreativeRequestSvc struct {
	repo     domain.CreativeRequestRepository
	storage  domain.StorageProvider
	notifier domain.Notifier
}

func NewCreativeRequestSvc(repo domain.CreativeRequestRepository, storage domain.StorageProvider, notifier domain.Notifier) *CreativeRequestSvc {
	return &CreativeRequestSvc{repo: repo, storage: storage, notifier: notifier}
}

func (s *CreativeRequestSvc) CreateRequest(ctx context.Context, input *domain.UploadCreativeRequestInput) (*domain.CreativeRequest, error) {
	req := &domain.CreativeRequest{
		ClientID:             input.ClientID,
		ProjectID:            input.ProjectID,
		Title:                input.Title,
		Description:          input.Description,
		ServiceType:          input.ServiceType,
		Priority:             input.Priority,
		Deadline:             input.Deadline,
		TargetAudience:       input.TargetAudience,
		Platform:             input.Platform,
		Dimensions:           input.Dimensions,
		ReferenceLinks:       input.ReferenceLinks,
		ExpectedDeliverables: input.ExpectedDeliverables,
		BrandGuidelines:      input.BrandGuidelines,
		Status:               "pending",
	}

	err := s.repo.CreateRequest(ctx, req)
	if err != nil {
		return nil, fmt.Errorf("create request: %w", err)
	}

	// Upload and save references
	for i, refReader := range input.References {
		filename := input.ReferenceNames[i]
		uniqueKey := fmt.Sprintf("requests/%d/%d_ref_%s", req.ID, time.Now().UnixNano(), filename)

		key, err := s.storage.Upload(ctx, uniqueKey, refReader)
		if err != nil {
			return nil, fmt.Errorf("upload reference file '%s': %w", filename, err)
		}

		ref := &domain.CreativeRequestReference{
			CreativeRequestID: req.ID,
			S3Key:             key,
			Filename:          filename,
		}

		err = s.repo.AddReference(ctx, ref)
		if err != nil {
			return nil, fmt.Errorf("save reference record: %w", err)
		}

		ref.DownloadURL = s.storage.DownloadURL(ctx, ref.S3Key)
		req.References = append(req.References, ref)
	}

	// Create initial history log
	history := &domain.CreativeRequestHistory{
		CreativeRequestID: req.ID,
		Status:            req.Status,
		ChangedBy:         input.ClientID, // In this flow, client_id is a user_id
		Notes:             "Creative request submitted by client.",
	}
	_ = s.repo.AddHistoryEntry(ctx, history)

	// Dispatch instant notification email for newly created creative request
	if s.notifier != nil {
		go func(r *domain.CreativeRequest) {
			subject := fmt.Sprintf("🎨 New Creative Request: %s [%s]", r.Title, r.ServiceType)
			html := fmt.Sprintf(`
				<div style="font-family: Arial, sans-serif; padding: 20px; color: #333; background-color: #f9f9fb; border-radius: 12px;">
					<h2 style="color: #7c3aed; margin-bottom: 10px;">New Creative Brief Submitted!</h2>
					<p style="font-size: 14px;">A new creative request has been logged by client <strong>#%d</strong>.</p>
					
					<div style="background: #ffffff; padding: 15px; border-radius: 10px; border: 1px solid #e5e7eb; margin: 15px 0;">
						<p style="margin: 5px 0;"><strong>Service Category:</strong> %s</p>
						<p style="margin: 5px 0;"><strong>Title:</strong> %s</p>
						<p style="margin: 5px 0;"><strong>Priority:</strong> <span style="text-transform: uppercase; color: #dc2626; font-weight: bold;">%s</span></p>
						<p style="margin: 5px 0;"><strong>Description:</strong> %s</p>
					</div>

					<p style="font-size: 13px; color: #6b7280;">Log in to the Velnora Admin Portal to assign a designer and review deliverables:</p>
					<a href="http://localhost:3000/admin" style="display: inline-block; background-color: #7c3aed; color: #ffffff; padding: 10px 20px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 13px;">Open Velnora Admin Dashboard &rarr;</a>
				</div>
			`, r.ClientID, r.ServiceType, r.Title, r.Priority, r.Description)

			_ = s.notifier.Send("admin@velnora.studio", subject, html)
		}(req)
	}

	return req, nil
}

func (s *CreativeRequestSvc) GetRequest(ctx context.Context, id int64) (*domain.CreativeRequest, error) {
	req, err := s.repo.GetRequest(ctx, id)
	if err != nil {
		return nil, err
	}

	for _, ref := range req.References {
		ref.DownloadURL = s.storage.DownloadURL(ctx, ref.S3Key)
	}

	return req, nil
}

func (s *CreativeRequestSvc) ListRequests(ctx context.Context, filter *domain.CreativeRequestFilter) ([]*domain.CreativeRequest, int, error) {
	reqs, total, err := s.repo.ListRequests(ctx, filter)
	if err != nil {
		return nil, 0, err
	}

	for _, req := range reqs {
		for _, ref := range req.References {
			ref.DownloadURL = s.storage.DownloadURL(ctx, ref.S3Key)
		}
	}

	return reqs, total, nil
}

func (s *CreativeRequestSvc) UpdateRequestStatus(ctx context.Context, id int64, status string, changedBy int64, notes string) error {
	if err := s.repo.UpdateRequestStatus(ctx, id, status); err != nil {
		return err
	}

	history := &domain.CreativeRequestHistory{
		CreativeRequestID: id,
		Status:            status,
		ChangedBy:         changedBy,
		Notes:             notes,
	}
	_ = s.repo.AddHistoryEntry(ctx, history)

	return nil
}

func (s *CreativeRequestSvc) UpdateRequestProgress(ctx context.Context, id int64, progress int, changedBy int64) error {
	if err := s.repo.UpdateRequestProgress(ctx, id, progress); err != nil {
		return err
	}

	history := &domain.CreativeRequestHistory{
		CreativeRequestID: id,
		Status:            "progress_update",
		ChangedBy:         changedBy,
		Notes:             fmt.Sprintf("Progress updated to %d%%.", progress),
	}
	_ = s.repo.AddHistoryEntry(ctx, history)

	return nil
}

func (s *CreativeRequestSvc) UpdateRequestAssignee(ctx context.Context, id int64, designerID *int64, changedBy int64) error {
	return s.repo.UpdateRequestAssignee(ctx, id, designerID)
}

func (s *CreativeRequestSvc) GetHistory(ctx context.Context, requestID int64) ([]*domain.CreativeRequestHistory, error) {
	return s.repo.GetHistory(ctx, requestID)
}

func (s *CreativeRequestSvc) DeleteRequest(ctx context.Context, id int64) error {
	return s.repo.DeleteRequest(ctx, id)
}
