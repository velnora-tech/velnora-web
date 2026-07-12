package httpserver

import (
    "encoding/json"
    "log"
    "net/http"
    "strconv"

    "github.com/go-chi/chi/v5"
    "github.com/jackc/pgx/v5/pgxpool"
    httpSwagger "github.com/swaggo/http-swagger"
    "github.com/velnora/velnora-backend/internal/platform/config"
    "github.com/velnora/velnora-backend/internal/platform/middleware"
    userpkg "github.com/velnora/velnora-backend/internal/user"
    crm "github.com/velnora/velnora-backend/internal/crm"
    project "github.com/velnora/velnora-backend/internal/project"
    asset "github.com/velnora/velnora-backend/internal/asset"
    "github.com/velnora/velnora-backend/internal/notification"
    finance "github.com/velnora/velnora-backend/internal/finance"
    support "github.com/velnora/velnora-backend/internal/support"
    hr "github.com/velnora/velnora-backend/internal/hr"
    
    _ "github.com/velnora/velnora-backend/docs"
)


// NewRouter creates the HTTP router and registers routes.
func NewRouter(db *pgxpool.Pool, cfg *config.Config) chi.Router {
    r := chi.NewRouter()

    // request logging and CORS
    r.Use(middleware.Logging)
    r.Use(middleware.CORS)

    r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
        w.Header().Set("Content-Type", "application/json")
        _ = json.NewEncoder(w).Encode(map[string]string{"status": "ok"})
    })

    // swagger UI
    r.Get("/swagger/*", httpSwagger.WrapHandler)

    // wire user domain
    userRepo := userpkg.NewRepository(db)
    userSvc := userpkg.NewService(userRepo, cfg.JWTSecret)
    userpkg.RegisterRoutes(r, userSvc)

    // wire project domain
    projectRepo := project.NewRepository(db)
    projectSvc := project.NewService(projectRepo)
    project.RegisterRoutes(r, projectSvc)

    // wire crm domain (pass project service so MarkAsWon can create projects)
    crmRepo := crm.NewRepository(db)
    crmSvc := crm.NewService(crmRepo, projectSvc)
    crm.RegisterRoutes(r, crmSvc)

    // wire asset domain (with local storage and console notifier)
    assetRepo := asset.NewRepository(db)
    storage := asset.NewLocalStorageProvider("./uploads")
    notifier := notification.NewConsoleNotifier()
    assetSvc := asset.NewService(assetRepo, storage, notifier)
    asset.RegisterRoutes(r, assetSvc)

    // protect /me with auth middleware
    r.Group(func(rr chi.Router) {
        rr.Use(middleware.AuthMiddleware(cfg.JWTSecret))
        rr.Get("/me", func(w http.ResponseWriter, r *http.Request) {
            uid, ok := middleware.UserIDFromContext(r.Context())
            if !ok || uid == nil {
                log.Println("GET /me: failed to get user ID from context")
                http.Error(w, "unauthorized", http.StatusUnauthorized)
                return
            }
            // convert uid to int64 if possible
            var id int64
            switch v := uid.(type) {
            case int64:
                id = v
            case string:
                id, _ = strconv.ParseInt(v, 10, 64)
            }
            u, err := userRepo.GetUserByID(r.Context(), id)
            if err != nil {
                log.Printf("GET /me: user not found: %v", err)
                http.Error(w, "not found", http.StatusNotFound)
                return
            }
            _ = json.NewEncoder(w).Encode(map[string]interface{}{"id": u.ID, "email": u.Email, "name": u.Name, "role": u.Role, "created_at": u.CreatedAt})
        })

        // wire finance domain
        financeRepo := finance.NewRepository(db)
        financeSvc := finance.NewService(financeRepo)
        finance.RegisterRoutes(rr, financeSvc)

        // wire support domain
        supportRepo := support.NewRepository(db)
        supportSvc := support.NewService(supportRepo)
        support.RegisterRoutes(rr, supportSvc)

        // wire hr domain
        hrRepo := hr.NewRepository(db)
        hrSvc := hr.NewService(hrRepo)
        hr.RegisterRoutes(rr, hrSvc)
    })

    // Serve static files from ../velnora-frontend folder
    fs := http.FileServer(http.Dir("../velnora-frontend"))
    r.Handle("/*", fs)

    return r
}
