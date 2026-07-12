package main

import (
    "context"
    "log"
    "net/http"
    "time"

    "github.com/velnora/velnora-backend/internal/platform/config"
    pgb "github.com/velnora/velnora-backend/internal/platform/db"
    "github.com/velnora/velnora-backend/internal/platform/httpserver"
)

// @title           Velnora Backend API
// @version         1.0.0
// @description     Agency management platform for lead tracking, project management, and asset handling
// @contact.name    Velnora Team
// @license.name    Proprietary
// @host            localhost:8080
// @basePath        /
// @schemes         http https
// @securityDefinitions.apikey Bearer
// @in              header
// @name            Authorization
// @description     JWT token with "Bearer " prefix (e.g., "Bearer eyJhbGc...")
func main() {
    ctx := context.Background()

    cfg, err := config.LoadConfig()
    if err != nil {
        log.Fatalf("load config: %v", err)
    }

    pool, err := pgb.NewPostgresPool(ctx, cfg)
    if err != nil {
        log.Fatalf("connect db: %v", err)
    }
    defer pool.Close()

    log.Println("connected to database")

    r := httpserver.NewRouter(pool, cfg)

    srv := &http.Server{
        Addr:         ":" + cfg.Port,
        Handler:      r,
        ReadTimeout:  5 * time.Second,
        WriteTimeout: 10 * time.Second,
        IdleTimeout:  120 * time.Second,
    }

    log.Printf("starting server on %s", srv.Addr)
    if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
        log.Fatalf("server error: %v", err)
    }
}
