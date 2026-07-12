package httpserver

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	httpSwagger "github.com/swaggo/http-swagger"

	"github.com/velnora/velnora-backend/internal/asset"
	"github.com/velnora/velnora-backend/internal/controller"
	"github.com/velnora/velnora-backend/internal/notification"
	"github.com/velnora/velnora-backend/internal/platform/config"
	"github.com/velnora/velnora-backend/internal/platform/middleware"
	"github.com/velnora/velnora-backend/internal/repository"
	"github.com/velnora/velnora-backend/internal/service"

	_ "github.com/velnora/velnora-backend/docs"
)

// NewRouter creates the HTTP router, instantiates repository, service, and controller layers, and registers all routes.
func NewRouter(db *pgxpool.Pool, cfg *config.Config) chi.Router {
	r := chi.NewRouter()

	// Request logging and CORS
	r.Use(middleware.Logging)
	r.Use(middleware.CORS)

	// Health check
	r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]string{"status": "ok"})
	})

	// Swagger UI
	r.Get("/swagger/*", httpSwagger.WrapHandler)

	// Dependency Injection: Repositories
	userRepo := repository.NewUserRepo(db)
	projectRepo := repository.NewProjectRepo(db)
	crmRepo := repository.NewCRMRepo(db)
	financeRepo := repository.NewFinanceRepo(db)
	supportRepo := repository.NewSupportRepo(db)
	hrRepo := repository.NewHRRepo(db)
	assetRepo := repository.NewAssetRepo(db)

	// Dependency Injection: Third-Party & Stubs
	storage := asset.NewLocalStorageProvider("./uploads")
	notifier := notification.NewConsoleNotifier()

	// Dependency Injection: Services
	projectSvc := service.NewProjectSvc(projectRepo)
	userSvc := service.NewUserSvc(userRepo, projectSvc, cfg.JWTSecret, cfg.AdminEmail, cfg.AdminPassword)
	crmSvc := service.NewCRMSvc(crmRepo, projectSvc)
	financeSvc := service.NewFinanceSvc(financeRepo)
	supportSvc := service.NewSupportSvc(supportRepo)
	hrSvc := service.NewHRSvc(hrRepo)
	assetSvc := service.NewAssetSvc(assetRepo, storage, notifier)

	// Dependency Injection: Controllers
	userCtrl := controller.NewUserCtrl(userSvc)
	projectCtrl := controller.NewProjectCtrl(projectSvc)
	crmCtrl := controller.NewCRMCtrl(crmSvc)
	financeCtrl := controller.NewFinanceCtrl(financeSvc)
	supportCtrl := controller.NewSupportCtrl(supportSvc)
	hrCtrl := controller.NewHRCtrl(hrSvc)
	assetCtrl := controller.NewAssetCtrl(assetSvc)

	// ─── Unprotected Routes ───────────────────────────────────────────────────

	// Authentication
	r.Post("/auth/signup", userCtrl.Signup)
	r.Post("/auth/login", userCtrl.Login)

	// CRM
	r.Post("/crm/leads", crmCtrl.CreateLead)
	r.Get("/crm/leads", crmCtrl.ListLeads)
	r.Get("/crm/leads/{id}", crmCtrl.GetLead)
	r.Patch("/crm/leads/{id}/status", crmCtrl.UpdateLeadStatus)
	r.Post("/crm/leads/{id}/won", crmCtrl.MarkLeadWon)

	// Projects
	r.Get("/projects", projectCtrl.ListProjects)
	r.Get("/projects/{id}", projectCtrl.GetProject)
	r.Post("/projects/{id}/tasks", projectCtrl.AddTask)
	r.Patch("/tasks/{id}/status", projectCtrl.UpdateTaskStatus)
	r.Post("/projects/{id}/brief", projectCtrl.CreateClientBrief)
	r.Get("/projects/{id}/brief", projectCtrl.GetClientBrief)
	r.Post("/projects/{id}/kpis", projectCtrl.AddProjectKPI)
	r.Patch("/kpis/{id}", projectCtrl.UpdateProjectKPIValue)
	r.Post("/projects/{id}/meetings", projectCtrl.AddMeetingNote)
	r.Get("/projects/{id}/meetings", projectCtrl.GetMeetingNotes)

	// Assets
	r.Post("/projects/{projectID}/assets", assetCtrl.UploadAsset)
	r.Get("/projects/{projectID}/assets", assetCtrl.ListAssets)
	r.Patch("/assets/{id}/status", assetCtrl.UpdateAssetStatus)

	// ─── Protected Routes ─────────────────────────────────────────────────────
	r.Group(func(rr chi.Router) {
		rr.Use(middleware.AuthMiddleware(cfg.JWTSecret))

		// User
		rr.Get("/me", userCtrl.Me)
		rr.Get("/users", userCtrl.ListUsers)

		// Projects
		rr.Post("/projects", projectCtrl.CreateProject)
		rr.Patch("/projects/{id}", projectCtrl.UpdateProject)

		// Finance
		rr.Post("/finance/invoices", financeCtrl.CreateInvoice)
		rr.Get("/finance/invoices/{id}", financeCtrl.GetInvoice)
		rr.Get("/finance/invoices", financeCtrl.ListInvoices)
		rr.Patch("/finance/invoices/{id}/status", financeCtrl.UpdateInvoiceStatus)
		rr.Post("/finance/payments", financeCtrl.RecordPayment)
		rr.Get("/finance/payments", financeCtrl.ListPayments)

		// Support
		rr.Post("/support/tickets", supportCtrl.CreateTicket)
		rr.Get("/support/tickets/{id}", supportCtrl.GetTicket)
		rr.Get("/support/tickets", supportCtrl.ListTickets)
		rr.Patch("/support/tickets/{id}/status", supportCtrl.UpdateTicketStatus)
		rr.Post("/support/tickets/{id}/messages", supportCtrl.AddMessage)
		rr.Get("/support/tickets/{id}/messages", supportCtrl.ListMessages)

		// HR
		rr.Post("/hr/attendance/checkin", hrCtrl.CheckIn)
		rr.Post("/hr/attendance/checkout", hrCtrl.CheckOut)
		rr.Get("/hr/attendance", hrCtrl.GetAttendance)
		rr.Post("/hr/leave/requests", hrCtrl.RequestLeave)
		rr.Get("/hr/leave/requests/my", hrCtrl.GetLeaveRequests)
		rr.Get("/hr/leave/requests", hrCtrl.GetAllLeaveRequests)
		rr.Patch("/hr/leave/requests/{id}", hrCtrl.UpdateLeaveStatus)
	})

	// Serve static files from ../velnora-frontend folder
	fs := http.FileServer(http.Dir("../velnora-frontend"))
	r.Handle("/*", fs)

	return r
}
