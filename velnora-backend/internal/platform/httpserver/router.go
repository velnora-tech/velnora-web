package httpserver

import (
	"context"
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
	"github.com/velnora/velnora-backend/internal/platform/turnstile"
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
	creativeRequestRepo := repository.NewCreativeRequestRepo(db)
	creativeCommentRepo := repository.NewCreativeCommentRepo(db)
	pricingRepo := repository.NewPricingRepo(db)
	blogRepo := repository.NewBlogRepo(db)
	socialCaptionRepo := repository.NewSocialCaptionRepo(db)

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
	creativeRequestSvc := service.NewCreativeRequestSvc(creativeRequestRepo, storage, notifier)
	creativeCommentSvc := service.NewCreativeCommentSvc(creativeCommentRepo, storage)
	pricingSvc := service.NewPricingSvc(pricingRepo)
	blogSvc := service.NewBlogSvc(blogRepo)
	socialCaptionSvc := service.NewSocialCaptionSvc(socialCaptionRepo)

	// Dependency Injection: Controllers
	verifier := turnstile.New(cfg.TurnstileSecretKey, cfg.TurnstileAllowedHosts, cfg.FrontendURL)
	userCtrl := controller.NewUserCtrl(userSvc, verifier.Verify)
	var sendRecovery func(context.Context, string, string) error
	if cfg.ResendAPIKey != "" && cfg.ResendFrom != "" {
		sendRecovery = func(ctx context.Context, email, link string) error {
			return notification.SendRecoveryEmail(ctx, cfg.ResendAPIKey, cfg.ResendFrom, email, link)
		}
	}
	recoveryCtrl := controller.NewPasswordRecoveryCtrl(service.NewPasswordRecovery(userRepo, cfg.FrontendURL, sendRecovery), nil)
	projectCtrl := controller.NewProjectCtrl(projectSvc)
	crmCtrl := controller.NewCRMCtrl(crmSvc, verifier.Verify)
	financeCtrl := controller.NewFinanceCtrl(financeSvc)
	supportCtrl := controller.NewSupportCtrl(supportSvc)
	hrCtrl := controller.NewHRCtrl(hrSvc)
	assetCtrl := controller.NewAssetCtrl(assetSvc)
	creativeRequestCtrl := controller.NewCreativeRequestCtrl(creativeRequestSvc, projectSvc)
	creativeCommentCtrl := controller.NewCreativeCommentCtrl(creativeCommentSvc)
	pricingCtrl := controller.NewPricingCtrl(pricingSvc)
	departmentCtrl := controller.NewServiceDepartmentCtrl(repository.NewServiceDepartmentRepo(db))
	blogCtrl := controller.NewBlogCtrl(blogSvc)
	portfolioCtrl := controller.NewPortfolioCtrl(repository.NewPortfolioRepo(db))
	profiles := controller.WebsiteProfiles{DB: db}
	staff := controller.StaffWorkflow{DB: db, SuperAdminID: cfg.SuperAdminUserID, DiscordEvents: cfg.DiscordWorkflowWebhook != ""}
	userCtrl.CanManageAdmins = staff.IsSuperAdmin
	profiles.CanManageHierarchy = staff.IsSuperAdmin
	socialCaptionCtrl := controller.NewSocialCaptionCtrl(socialCaptionSvc)

	// ─── Unprotected Routes ───────────────────────────────────────────────────

	// Authentication
	r.Post("/auth/signup", userCtrl.Signup)
	r.Post("/auth/login", userCtrl.Login)
	r.Post("/auth/oauth-sync", controller.NewOAuthSyncCtrl(cfg.SupabaseURL, cfg.SupabaseKey, userSvc.SyncProviderUser).ServeHTTP)
	r.Post("/auth/forgot-password", recoveryCtrl.Forgot)
	r.Post("/auth/reset-password", recoveryCtrl.Reset)

	// CRM
	r.Post("/crm/leads", crmCtrl.CreateLead)
	r.Get("/crm/leads", crmCtrl.ListLeads)
	r.Get("/crm/leads/{id}", crmCtrl.GetLead)
	r.Patch("/crm/leads/{id}/status", crmCtrl.UpdateLeadStatus)
	r.Post("/crm/leads/{id}/won", crmCtrl.MarkLeadWon)

	// Projects
	r.Post("/projects/{id}/brief", projectCtrl.CreateClientBrief)
	r.Get("/projects/{id}/brief", projectCtrl.GetClientBrief)
	r.Post("/projects/{id}/kpis", projectCtrl.AddProjectKPI)
	r.Patch("/kpis/{id}", projectCtrl.UpdateProjectKPIValue)
	r.Post("/projects/{id}/meetings", projectCtrl.AddMeetingNote)
	r.Get("/projects/{id}/meetings", projectCtrl.GetMeetingNotes)

	// Assets
	r.Post("/projects/{projectID}/assets", assetCtrl.UploadAsset)
	r.Get("/projects/{projectID}/assets", assetCtrl.ListAssets)

	// Pricing (Public catalog)
	r.Get("/pricing", pricingCtrl.ListServices)
	r.Get("/service-departments", departmentCtrl.ListPublic)

	// Blogs (Public content)
	r.Get("/blogs", blogCtrl.ListPosts)
	r.Get("/blogs/{id}", blogCtrl.GetPost)
	r.Get("/portfolio", portfolioCtrl.List)
	r.Get("/website-profiles", profiles.Public)

	// ─── Protected Routes ─────────────────────────────────────────────────────
	r.Group(func(rr chi.Router) {
		rr.Use(middleware.AuthMiddleware(cfg.JWTSecret, userRepo.ActiveRole))
		if cfg.DiscordWorkflowWebhook != "" {
			rr.Use(func(next http.Handler) http.Handler {
				return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
					if role, _ := middleware.RoleFromContext(r.Context()); role == "admin" {
						r = r.WithContext(repository.WithWorkflowEvents(r.Context()))
					}
					next.ServeHTTP(w, r)
				})
			})
		}
		rr.With(middleware.RequireRole("admin")).Get("/admin/overview", controller.AdminOverview(projectSvc, creativeRequestSvc))
		rr.With(middleware.RequireRole("admin")).Get("/admin/service-departments", departmentCtrl.ListAdmin)
		rr.With(middleware.RequireRole("admin")).Post("/admin/service-departments", departmentCtrl.Save)
		rr.With(middleware.RequireRole("admin")).Put("/admin/service-departments/{id}", departmentCtrl.Save)
		rr.With(middleware.RequireRole("admin")).Patch("/admin/service-departments/{id}/availability", departmentCtrl.SetPublished)
		rr.With(middleware.RequireRole("admin")).Get("/admin/pricing", pricingCtrl.ListAdmin)
		rr.With(middleware.RequireRole("admin")).Patch("/admin/pricing/{id}/availability", pricingCtrl.SetEnabled)
		rr.Group(func(admin chi.Router) {
			admin.Use(middleware.RequireRole("admin"))
			admin.Post("/portfolio", portfolioCtrl.Create)
			admin.Get("/admin/portfolio", portfolioCtrl.ListAdmin)
			admin.Get("/admin/website-profiles", profiles.Admin)
			admin.Get("/admin/website-profiles/employees", profiles.Employees)
			admin.Post("/admin/website-profiles", profiles.Save)
			admin.Put("/admin/website-profiles/{id}", profiles.Save)
			admin.Patch("/admin/website-profiles/{id}/visibility", profiles.SetPublished)
			admin.Put("/portfolio/{id}", portfolioCtrl.Update)
			admin.Delete("/portfolio/{id}", portfolioCtrl.Delete)
		})

		// User
		rr.Get("/me", userCtrl.Me)
		rr.With(middleware.RequireRole("client")).Get("/client/notifications", staff.ClientNotifications)
		rr.With(middleware.RequireRole("client")).Patch("/client/notifications", staff.ReadClientNotifications)
		rr.Get("/assignment-workflow", staff.Queue)
		rr.With(middleware.RequireRole("admin")).Post("/admin/projects/{id}/brief", staff.CreateProjectBrief)
		rr.Post("/assignment-workflow/{id}/transition", staff.Transition)
		rr.Get("/assignment-workflow/team", staff.Team)
		rr.With(middleware.RequireRole("admin")).Get("/admin/staff-structure", staff.Structure)
		rr.With(middleware.RequireRole("admin")).Put("/admin/staff-structure/my-team", staff.SaveMyTeam)
		rr.With(middleware.RequireRole("admin")).Get("/admin/staff-roles", staff.Roles)
		rr.With(staff.RequireSuperAdmin).Put("/admin/staff-roles", staff.SaveRole)
		rr.With(staff.RequireSuperAdmin).Put("/admin/staff-structure/members/{id}", staff.SaveStaff)
		rr.With(staff.RequireSuperAdmin).Put("/admin/staff-structure/phases/{id}", staff.SavePhase)
		rr.Put("/user/profile", userCtrl.UpdateProfile)
		rr.Post("/user/change-password", userCtrl.ChangePassword)

		// HR
		rr.Group(func(hr chi.Router) {
			hr.Use(middleware.RequireRole("admin", "hr", "employee", "team"))
			hr.With(middleware.RequireRole("admin", "hr")).Post("/hr/team-members", userCtrl.CreateTeamMember)
			hr.With(middleware.RequireRole("admin", "hr")).Delete("/hr/team-members/{id}", userCtrl.RemoveTeamMember)
			hr.With(middleware.RequireRole("admin", "hr")).Get("/hr/team-members", userCtrl.ListTeamMembers)
			hr.Post("/hr/attendance/checkin", hrCtrl.CheckIn)
			hr.Post("/hr/attendance/checkout", hrCtrl.CheckOut)
			hr.Get("/hr/attendance", hrCtrl.GetAttendance)
			hr.With(middleware.RequireRole("admin", "hr")).Get("/hr/attendance/team", hrCtrl.GetTeamAttendanceDay)
			hr.Post("/hr/leave/requests", hrCtrl.RequestLeave)
			hr.Get("/hr/leave/requests/my", hrCtrl.GetLeaveRequests)
			hr.With(middleware.RequireRole("admin", "hr")).Get("/hr/leave/requests", hrCtrl.GetAllLeaveRequests)
			hr.With(middleware.RequireRole("admin", "hr")).Patch("/hr/leave/requests/{id}", hrCtrl.UpdateLeaveStatus)
		})

		rr.Group(func(rr chi.Router) {
			rr.Use(middleware.RequireRole("admin", "employee", "team", "client"))
			rr.Get("/users", userCtrl.ListUsers)
			rr.Get("/assets", assetCtrl.ListLibrary)

			// Projects
			rr.Get("/projects", projectCtrl.ListProjects)
			rr.Get("/projects/{id}", projectCtrl.GetProject)
			rr.Get("/projects/{id}/tasks", projectCtrl.ListTasks)
			rr.Post("/projects/{id}/tasks", projectCtrl.AddTask)
			rr.Patch("/tasks/{id}/status", projectCtrl.UpdateTaskStatus)
			rr.Patch("/assets/{id}/status", assetCtrl.UpdateAssetStatus)
			rr.Get("/projects/{id}/kpis", projectCtrl.ListKPIs)
			rr.Post("/projects", projectCtrl.CreateProject)
			rr.With(middleware.RequireRole("admin")).Delete("/projects/{id}", projectCtrl.DeleteProject)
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

			// Creative Requests & Studio Engine
			rr.Get("/creative-requests", creativeRequestCtrl.ListRequests)
			rr.Post("/creative-requests", creativeRequestCtrl.CreateRequest)
			rr.With(staff.BriefAccess("id", "read")).Get("/creative-requests/{id}", creativeRequestCtrl.GetRequest)
			rr.With(staff.BriefAccess("id", "read")).Get("/creative-requests/{id}/references/{referenceID}", creativeRequestCtrl.ReferenceFile(storage.Open))
			rr.With(staff.BriefAccess("id", "status")).Patch("/creative-requests/{id}/status", creativeRequestCtrl.UpdateStatus)
			rr.With(staff.BriefAccess("id", "progress")).Patch("/creative-requests/{id}/progress", creativeRequestCtrl.UpdateProgress)
			rr.With(staff.BriefAccess("id", "assign")).Patch("/creative-requests/{id}/assign", creativeRequestCtrl.AssignDesigner)
			rr.With(staff.BriefAccess("id", "assign")).Patch("/creative-requests/{id}/assignee", creativeRequestCtrl.AssignDesigner)
			rr.With(staff.BriefAccess("id", "read")).Get("/creative-requests/{id}/history", creativeRequestCtrl.GetHistory)
			rr.With(staff.BriefAccess("id", "delete")).Delete("/creative-requests/{id}", creativeRequestCtrl.DeleteRequest)

			// Creative Comments
			rr.With(staff.BriefAccess("requestId", "read")).Post("/creative-requests/{requestId}/comments", creativeCommentCtrl.AddComment)
			rr.With(staff.BriefAccess("requestId", "read")).Get("/creative-requests/{requestId}/comments", creativeCommentCtrl.ListComments)
			rr.Post("/assets/{assetId}/comments", creativeCommentCtrl.AddComment)
			rr.Get("/assets/{assetId}/comments", creativeCommentCtrl.ListComments)

			// Pricing Management (Admin)
			rr.With(middleware.RequireRole("admin")).Post("/pricing", pricingCtrl.CreateService)
			rr.With(middleware.RequireRole("admin")).Put("/pricing/{id}", pricingCtrl.UpdateService)
			rr.With(middleware.RequireRole("admin")).Delete("/pricing/{id}", pricingCtrl.DeleteService)

			// Blog Management (Admin)
			rr.Post("/blogs", blogCtrl.CreatePost)
			rr.Put("/blogs/{id}", blogCtrl.UpdatePost)
			rr.Delete("/blogs/{id}", blogCtrl.DeletePost)

			// Social Captions
			rr.With(middleware.RequireRole("admin", "employee", "team")).Post("/social-captions", socialCaptionCtrl.SaveCaption)
			rr.With(middleware.RequireRole("admin", "employee", "team")).Get("/social-captions", socialCaptionCtrl.ListCaptions)
		})
	})

	// Serve static files from ../velnora-frontend folder
	fs := http.FileServer(http.Dir("../velnora-frontend"))
	r.Handle("/*", fs)

	return r
}
