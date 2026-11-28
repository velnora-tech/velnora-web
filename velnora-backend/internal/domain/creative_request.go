package domain

import (
	"context"
	"io"
	"time"
)

type CreativeRequest struct {
	PhaseID              *int16                      `json:"phase_id"`
	ID                   int64                       `json:"id"`
	ClientID             int64                       `json:"client_id"`
	ProjectID            *int64                      `json:"project_id"`
	Title                string                      `json:"title"`
	Description          string                      `json:"description"`
	ServiceType          string                      `json:"service_type"`
	Priority             string                      `json:"priority"`
	Deadline             *time.Time                  `json:"deadline"`
	TargetAudience       string                      `json:"target_audience"`
	Platform             string                      `json:"platform"`
	Dimensions           string                      `json:"dimensions"`
	ReferenceLinks       string                      `json:"reference_links"`
	ExpectedDeliverables string                      `json:"expected_deliverables"`
	BrandGuidelines      string                      `json:"brand_guidelines"`
	Status               string                      `json:"status"`
	AssignedTo           *int64                      `json:"assigned_to"`
	Progress             int                         `json:"progress"`
	ExpectedDelivery     *time.Time                  `json:"expected_delivery"`
	CreatedAt            time.Time                   `json:"created_at"`
	UpdatedAt            time.Time                   `json:"updated_at"`
	AssignedName         string                      `json:"assigned_name,omitempty"`
	ProjectName          string                      `json:"project_name,omitempty"`
	References           []*CreativeRequestReference `json:"references,omitempty"`
}

type CreativeRequestReference struct {
	ID                int64     `json:"id"`
	CreativeRequestID int64     `json:"creative_request_id"`
	S3Key             string    `json:"s3_key"`
	Filename          string    `json:"filename"`
	CreatedAt         time.Time `json:"created_at"`
	DownloadURL       string    `json:"download_url,omitempty"`
}

type CreativeRequestHistory struct {
	ID                int64     `json:"id"`
	CreativeRequestID int64     `json:"creative_request_id"`
	Status            string    `json:"status"`
	ChangedBy         int64     `json:"changed_by"`
	ChangedByName     string    `json:"changed_by_name,omitempty"`
	Notes             string    `json:"notes"`
	CreatedAt         time.Time `json:"created_at"`
}

type CreativeRequestFilter struct {
	StaffViewerID *int64
	ClientID      *int64
	ProjectID     *int64
	AssignedTo    *int64
	Status        string
	ServiceType   string
	Priority      string
	Search        string
	Limit         int
	Offset        int
}

type UploadCreativeRequestInput struct {
	ClientID             int64
	ProjectID            *int64
	Title                string
	Description          string
	ServiceType          string
	Priority             string
	Deadline             *time.Time
	TargetAudience       string
	Platform             string
	Dimensions           string
	ReferenceLinks       string
	ExpectedDeliverables string
	BrandGuidelines      string
	References           []io.Reader
	ReferenceNames       []string
}

type CreativeRequestRepository interface {
	CreateRequest(ctx context.Context, req *CreativeRequest) error
	GetRequest(ctx context.Context, id int64) (*CreativeRequest, error)
	ListRequests(ctx context.Context, filter *CreativeRequestFilter) ([]*CreativeRequest, int, error)
	UpdateRequestStatus(ctx context.Context, id int64, status string) error
	UpdateRequestProgress(ctx context.Context, id int64, progress int) error
	UpdateRequestAssignee(ctx context.Context, id int64, designerID *int64) error
	AddReference(ctx context.Context, ref *CreativeRequestReference) error
	AddHistoryEntry(ctx context.Context, h *CreativeRequestHistory) error
	GetHistory(ctx context.Context, requestID int64) ([]*CreativeRequestHistory, error)
	DeleteRequest(ctx context.Context, id int64) error
}

type CreativeRequestService interface {
	CreateRequest(ctx context.Context, input *UploadCreativeRequestInput) (*CreativeRequest, error)
	GetRequest(ctx context.Context, id int64) (*CreativeRequest, error)
	ListRequests(ctx context.Context, filter *CreativeRequestFilter) ([]*CreativeRequest, int, error)
	UpdateRequestStatus(ctx context.Context, id int64, status string, changedBy int64, notes string) error
	UpdateRequestProgress(ctx context.Context, id int64, progress int, changedBy int64) error
	UpdateRequestAssignee(ctx context.Context, id int64, designerID *int64, changedBy int64) error
	GetHistory(ctx context.Context, requestID int64) ([]*CreativeRequestHistory, error)
	DeleteRequest(ctx context.Context, id int64) error
}

// ── Creative Comments ──

type CreativeComment struct {
	ID                int64     `json:"id"`
	CreativeRequestID *int64    `json:"creative_request_id,omitempty"`
	AssetID           *int64    `json:"asset_id,omitempty"`
	SenderID          int64     `json:"sender_id"`
	SenderName        string    `json:"sender_name,omitempty"`
	SenderRole        string    `json:"sender_role,omitempty"`
	Message           string    `json:"message"`
	AttachmentKey     *string   `json:"attachment_key,omitempty"`
	AttachmentName    *string   `json:"attachment_name,omitempty"`
	AttachmentURL     string    `json:"attachment_url,omitempty"`
	CreatedAt         time.Time `json:"created_at"`
}

type AddCommentInput struct {
	CreativeRequestID *int64
	AssetID           *int64
	SenderID          int64
	Message           string
	Attachment        io.Reader
	AttachmentName    string
}

type CreativeCommentRepository interface {
	CreateComment(ctx context.Context, c *CreativeComment) error
	ListCommentsByRequest(ctx context.Context, requestID int64) ([]*CreativeComment, error)
	ListCommentsByAsset(ctx context.Context, assetID int64) ([]*CreativeComment, error)
}

type CreativeCommentService interface {
	AddComment(ctx context.Context, input *AddCommentInput) (*CreativeComment, error)
	ListCommentsByRequest(ctx context.Context, requestID int64) ([]*CreativeComment, error)
	ListCommentsByAsset(ctx context.Context, assetID int64) ([]*CreativeComment, error)
}
