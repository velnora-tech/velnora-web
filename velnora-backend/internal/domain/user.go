// Package domain holds all domain models and the contracts (interfaces) that
// repository and service layers must satisfy. Nothing in this package imports
// any internal package — it is the pure core of the application.
package domain

import (
	"context"
	"errors"
	"io"
	"time"
)

var (
	ErrProviderAccount        = errors.New("provider sign-in requires a client account")
	ErrEmailInUse             = errors.New("an account with this email already exists")
	ErrUserNotFound           = errors.New("user not found")
	ErrInvalidCurrentPassword = errors.New("current password is incorrect")
)

// ─── Models ──────────────────────────────────────────────────────────────────

type User struct {
	ID           int64     `json:"id"`
	Email        string    `json:"email"`
	PasswordHash string    `json:"-"`
	Role         string    `json:"role"`
	Name         string    `json:"name"`
	Company      string    `json:"company,omitempty"`
	Phone        string    `json:"phone,omitempty"`
	Avatar       string    `json:"avatar,omitempty"`
	CreatedAt    time.Time `json:"created_at"`
}

type UserProfileUpdate struct {
	Name    *string `json:"name"`
	Company *string `json:"company"`
	Phone   *string `json:"phone"`
	Avatar  *string `json:"avatar"`
}

type Project struct {
	ID                int64      `json:"id"`
	ClientID          *int64     `json:"client_id"`
	Name              string     `json:"name"`
	Phase             string     `json:"phase"`
	Status            string     `json:"status"`
	Budget            string     `json:"budget"`
	Requirements      string     `json:"requirements"`
	DeliveryDate      *time.Time `json:"delivery_date"`
	AssignedTo        *int64     `json:"assigned_to"`
	VerificationPhase int        `json:"verification_phase"`
	CreatedAt         time.Time  `json:"created_at"`
}

type Task struct {
	ID         int64      `json:"id"`
	ProjectID  int64      `json:"project_id"`
	Title      string     `json:"title"`
	Status     string     `json:"status"`
	AssigneeID *int64     `json:"assignee_id"`
	DueDate    *time.Time `json:"due_date"`
	CreatedAt  time.Time  `json:"created_at"`
}

type ClientBrief struct {
	ID                   int64     `json:"id"`
	ProjectID            int64     `json:"project_id"`
	DiscoveryNotes       string    `json:"discovery_notes"`
	CompetitorAnalysis   string    `json:"competitor_analysis"`
	AudienceProfile      string    `json:"audience_profile"`
	PositioningStatement string    `json:"positioning_statement"`
	CreatedAt            time.Time `json:"created_at"`
}

type ProjectKPI struct {
	ID           int64     `json:"id"`
	ProjectID    int64     `json:"project_id"`
	Name         string    `json:"name"`
	TargetValue  float64   `json:"target_value"`
	CurrentValue float64   `json:"current_value"`
	Unit         string    `json:"unit"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type MeetingNote struct {
	ID          int64     `json:"id"`
	ProjectID   int64     `json:"project_id"`
	Title       string    `json:"title"`
	Summary     string    `json:"summary"`
	ActionItems []string  `json:"action_items"`
	ScheduledAt time.Time `json:"scheduled_at"`
	CreatedAt   time.Time `json:"created_at"`
}

type Lead struct {
	ID        int64     `json:"id"`
	Name      string    `json:"name"`
	Email     string    `json:"email"`
	Company   string    `json:"company"`
	Budget    string    `json:"budget"`
	Message   string    `json:"message"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"created_at"`
}

type Client struct {
	ID           int64     `json:"id"`
	Name         string    `json:"name"`
	ContactEmail string    `json:"contact_email"`
	CreatedAt    time.Time `json:"created_at"`
}

type Invoice struct {
	ID        int64     `json:"id"`
	ProjectID int64     `json:"project_id"`
	Amount    float64   `json:"amount"`
	Status    string    `json:"status"`
	DueDate   time.Time `json:"due_date"`
	CreatedAt time.Time `json:"created_at"`
}

type Payment struct {
	ID            int64     `json:"id"`
	InvoiceID     int64     `json:"invoice_id"`
	Amount        float64   `json:"amount"`
	PaymentMethod string    `json:"payment_method"`
	TransactionID string    `json:"transaction_id"`
	PaidAt        time.Time `json:"paid_at"`
}

type SupportTicket struct {
	ID        int64     `json:"id"`
	ProjectID int64     `json:"project_id"`
	Subject   string    `json:"subject"`
	Status    string    `json:"status"`
	CreatedBy int64     `json:"created_by"`
	CreatedAt time.Time `json:"created_at"`
}

type TicketMessage struct {
	ID        int64     `json:"id"`
	TicketID  int64     `json:"ticket_id"`
	SenderID  int64     `json:"sender_id"`
	Message   string    `json:"message"`
	CreatedAt time.Time `json:"created_at"`
}

type AttendanceLog struct {
	ID        int64      `json:"id"`
	UserID    int64      `json:"user_id"`
	CheckIn   time.Time  `json:"check_in"`
	CheckOut  *time.Time `json:"check_out"`
	Status    string     `json:"status"`
	CreatedAt time.Time  `json:"created_at"`
}

type TeamAttendanceDay struct {
	UserID   int64      `json:"user_id"`
	Name     string     `json:"name"`
	Role     string     `json:"role"`
	CheckIn  *time.Time `json:"check_in"`
	CheckOut *time.Time `json:"check_out"`
}

type LeaveRequest struct {
	ID        int64     `json:"id"`
	UserID    int64     `json:"user_id"`
	StartDate string    `json:"start_date"`
	EndDate   string    `json:"end_date"`
	LeaveType string    `json:"leave_type"`
	Reason    string    `json:"reason"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"created_at"`
}

type Asset struct {
	ID         int64     `json:"id"`
	ProjectID  int64     `json:"project_id"`
	Filename   string    `json:"filename"`
	S3Key      *string   `json:"s3_key"`
	UploadedBy *int64    `json:"uploaded_by"`
	Status     string    `json:"status"`
	CreatedAt  time.Time `json:"created_at"`
}

type LibraryAsset struct {
	Asset
	Title         string  `json:"title"`
	Description   string  `json:"description"`
	Category      string  `json:"category"`
	ThumbnailKey  *string `json:"thumbnail_key"`
	PreviewKey    *string `json:"preview_key"`
	ParentID      *int64  `json:"parent_id"`
	Version       int     `json:"version"`
	Dimensions    string  `json:"dimensions"`
	FileSize      int64   `json:"file_size"`
	Tags          string  `json:"tags"`
	DownloadCount int     `json:"download_count"`
}

type AssetLibraryFilter struct {
	UserID, ProjectID, ParentID                       int64
	Role, Search, Category, Status, SortBy, SortOrder string
	Page, Limit                                       int
}

type AssetLibraryPage struct {
	Assets []LibraryAsset `json:"assets"`
	Total  int            `json:"total"`
	Page   int            `json:"page"`
	Limit  int            `json:"limit"`
}

// ─── External Providers (SOLID: DIP) ──────────────────────────────────────────

type StorageProvider interface {
	Upload(ctx context.Context, filename string, data io.Reader) (key string, err error)
	Delete(ctx context.Context, key string) error
	DownloadURL(ctx context.Context, key string) string
}

type Notifier interface {
	Send(to, subject, body string) error
}

// ─── Repository Interfaces (Dependency Inversion) ────────────────────────────

// UserRepository is the persistence contract for the user domain.
type UserRepository interface {
	CreateUser(ctx context.Context, u *User) error
	GetUserByEmail(ctx context.Context, email string) (*User, error)
	GetUserByID(ctx context.Context, id int64) (*User, error)
	ListUsers(ctx context.Context) ([]*User, error)
	RemoveTeamMember(ctx context.Context, id int64) (bool, error)
	UpdateProfile(ctx context.Context, id int64, update UserProfileUpdate) (*User, error)
	UpdateOwnPassword(ctx context.Context, id int64, previous, next string) (bool, error)
}

// ProjectRepository is the persistence contract for the project domain.
type ProjectRepository interface {
	DeleteProject(ctx context.Context, id int64) (bool, error)
	CreateProject(ctx context.Context, p *Project) error
	GetProject(ctx context.Context, id int64) (*Project, error)
	ListProjects(ctx context.Context) ([]*Project, error)
	UpdateProject(ctx context.Context, p *Project) error
	AddTask(ctx context.Context, t *Task) error
	ListTasks(ctx context.Context, projectID int64) ([]*Task, error)
	UpdateTaskStatus(ctx context.Context, id int64, status string) error
	CreateClientBrief(ctx context.Context, cb *ClientBrief) error
	GetClientBrief(ctx context.Context, projectID int64) (*ClientBrief, error)
	AddProjectKPI(ctx context.Context, k *ProjectKPI) error
	UpdateProjectKPIValue(ctx context.Context, id int64, val float64) error
	GetProjectKPIs(ctx context.Context, projectID int64) ([]*ProjectKPI, error)
	AddMeetingNote(ctx context.Context, mn *MeetingNote) error
	GetMeetingNotes(ctx context.Context, projectID int64) ([]*MeetingNote, error)
}

// CRMRepository is the persistence contract for the CRM domain.
type CRMRepository interface {
	CreateLead(ctx context.Context, l *Lead) error
	ListLeads(ctx context.Context) ([]*Lead, error)
	GetLeadByID(ctx context.Context, id int64) (*Lead, error)
	UpdateLeadStatus(ctx context.Context, id int64, status string) error
	CreateClient(ctx context.Context, c *Client) error
}

// FinanceRepository is the persistence contract for the finance domain.
type FinanceRepository interface {
	CreateInvoice(ctx context.Context, inv *Invoice) error
	GetInvoice(ctx context.Context, id int64) (*Invoice, error)
	ListInvoicesByProject(ctx context.Context, projectID int64) ([]*Invoice, error)
	UpdateInvoiceStatus(ctx context.Context, id int64, status string) error
	CreatePayment(ctx context.Context, p *Payment) error
	ListPaymentsByInvoice(ctx context.Context, invoiceID int64) ([]*Payment, error)
}

// SupportRepository is the persistence contract for the support domain.
type SupportRepository interface {
	CreateTicket(ctx context.Context, t *SupportTicket) error
	GetTicket(ctx context.Context, id int64) (*SupportTicket, error)
	ListTicketsByProject(ctx context.Context, projectID int64) ([]*SupportTicket, error)
	UpdateTicketStatus(ctx context.Context, id int64, status string) error
	CreateMessage(ctx context.Context, m *TicketMessage) error
	ListMessagesByTicket(ctx context.Context, ticketID int64) ([]*TicketMessage, error)
}

// HRRepository is the persistence contract for the HR domain.
type HRRepository interface {
	CheckIn(ctx context.Context, userID int64) error
	CheckOut(ctx context.Context, userID int64) error
	GetAttendance(ctx context.Context, userID int64) ([]AttendanceLog, error)
	GetTeamAttendanceDay(ctx context.Context, start, end time.Time) ([]TeamAttendanceDay, error)
	CreateLeaveRequest(ctx context.Context, req *LeaveRequest) error
	GetLeaveRequests(ctx context.Context, userID int64) ([]LeaveRequest, error)
	GetAllLeaveRequests(ctx context.Context) ([]LeaveRequest, error)
	UpdateLeaveStatus(ctx context.Context, id int64, status string) error
}

// AssetRepository is the persistence contract for the asset domain.
type AssetRepository interface {
	CreateAsset(ctx context.Context, a *Asset) error
	GetAsset(ctx context.Context, id int64) (*Asset, error)
	ListAssetsByProject(ctx context.Context, projectID int64) ([]*Asset, error)
	ListLibrary(ctx context.Context, filter AssetLibraryFilter) (AssetLibraryPage, error)
	UpdateAssetStatus(ctx context.Context, id int64, status string) error
}

// ─── Service Interfaces (Interface Segregation) ───────────────────────────────

// UserService defines business logic operations the controller can call.
type UserService interface {
	Signup(ctx context.Context, email, password, name, role string) (*User, error)
	Login(ctx context.Context, email, password string) (string, error)
	Me(ctx context.Context, id int64) (*User, error)
	ListUsers(ctx context.Context) ([]*User, error)
	RemoveTeamMember(ctx context.Context, id int64) (bool, error)
	UpdateProfile(ctx context.Context, id int64, update UserProfileUpdate) (*User, error)
	ChangePassword(ctx context.Context, id int64, current, next string) error
}

// ProjectService defines business logic for the project domain.
type ProjectService interface {
	DeleteProject(ctx context.Context, id int64) (bool, error)
	CreateProject(ctx context.Context, clientID int64, name, budget, requirements string, deliveryDate *time.Time) (*Project, error)
	GetProject(ctx context.Context, id int64) (*Project, error)
	ListProjects(ctx context.Context) ([]*Project, error)
	UpdateProject(ctx context.Context, id int64, name, phase, status, budget, requirements string, date *time.Time, assignedTo *int64, verificationPhase int) (*Project, error)
	AddTask(ctx context.Context, projectID int64, title string) (*Task, error)
	ListTasks(ctx context.Context, projectID int64) ([]*Task, error)
	GetProjectKPIs(ctx context.Context, projectID int64) ([]*ProjectKPI, error)
	UpdateTaskStatus(ctx context.Context, taskID int64, status string) error
	CreateClientBrief(ctx context.Context, projectID int64, notes, competitors, audience, positioning string) (*ClientBrief, error)
	GetClientBrief(ctx context.Context, projectID int64) (*ClientBrief, error)
	AddProjectKPI(ctx context.Context, projectID int64, name string, target float64, unit string) (*ProjectKPI, error)
	UpdateProjectKPIValue(ctx context.Context, kpiID int64, val float64) error
	AddMeetingNote(ctx context.Context, projectID int64, title, summary string, items []string, scheduledAt time.Time) (*MeetingNote, error)
	GetMeetingNotes(ctx context.Context, projectID int64) ([]*MeetingNote, error)
}

// CRMService defines business logic for the CRM domain.
type CRMService interface {
	CreateLead(ctx context.Context, name, email, company, budget, message string) (*Lead, error)
	ListLeads(ctx context.Context) ([]*Lead, error)
	GetLead(ctx context.Context, id int64) (*Lead, error)
	UpdateLeadStatus(ctx context.Context, id int64, status string) error
	MarkLeadWon(ctx context.Context, id int64) (*Project, error)
}

// FinanceService defines business logic for the finance domain.
type FinanceService interface {
	CreateInvoice(ctx context.Context, projectID int64, amount float64, dueDate time.Time) (*Invoice, error)
	GetInvoice(ctx context.Context, id int64) (*Invoice, error)
	ListInvoicesByProject(ctx context.Context, projectID int64) ([]*Invoice, error)
	UpdateInvoiceStatus(ctx context.Context, id int64, status string) error
	RecordPayment(ctx context.Context, invoiceID int64, amount float64, method, txID string) (*Payment, error)
	ListPaymentsByInvoice(ctx context.Context, invoiceID int64) ([]*Payment, error)
}

// SupportService defines business logic for the support domain.
type SupportService interface {
	CreateTicket(ctx context.Context, projectID int64, subject string, createdBy int64) (*SupportTicket, error)
	GetTicket(ctx context.Context, id int64) (*SupportTicket, error)
	ListTicketsByProject(ctx context.Context, projectID int64) ([]*SupportTicket, error)
	UpdateTicketStatus(ctx context.Context, id int64, status string) error
	AddMessage(ctx context.Context, ticketID, senderID int64, message string) (*TicketMessage, error)
	ListMessages(ctx context.Context, ticketID int64) ([]*TicketMessage, error)
}

// HRService defines business logic for the HR domain.
type HRService interface {
	CheckIn(ctx context.Context, userID int64) error
	CheckOut(ctx context.Context, userID int64) error
	GetAttendance(ctx context.Context, userID int64) ([]AttendanceLog, error)
	GetTeamAttendanceDay(ctx context.Context, start, end time.Time) ([]TeamAttendanceDay, error)
	RequestLeave(ctx context.Context, req *LeaveRequest) error
	GetLeaveRequests(ctx context.Context, userID int64) ([]LeaveRequest, error)
	GetAllLeaveRequests(ctx context.Context) ([]LeaveRequest, error)
	UpdateLeaveStatus(ctx context.Context, id int64, status string) error
}

// AssetService defines business logic for the asset domain.
type AssetService interface {
	UploadAsset(ctx context.Context, projectID int64, filename string, data io.Reader, uploadedBy *int64) (*Asset, error)
	GetAsset(ctx context.Context, id int64) (*Asset, error)
	ListAssets(ctx context.Context, projectID int64) ([]*Asset, error)
	ListLibrary(ctx context.Context, filter AssetLibraryFilter) (AssetLibraryPage, error)
	ApproveAsset(ctx context.Context, id int64) error
	RejectAsset(ctx context.Context, id int64) error
}
