package main

import (
	"context"
	"log"
	"log/slog"
	"net/http"
	"time"

	"github.com/velnora/velnora-backend/internal/notification"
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

	// Run database migrations automatically
	if err := pgb.AutoMigrate(ctx, pool); err != nil {
		log.Fatalf("failed to run database migrations: %v", err)
	}
	log.Println("database migrations applied successfully")

	// Run startup schema updates (constraints and columns check)
	_, err = pool.Exec(ctx, `
		ALTER TABLE projects DROP CONSTRAINT IF EXISTS projects_client_id_fkey;
		ALTER TABLE projects ADD CONSTRAINT projects_client_id_fkey FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE SET NULL;
		ALTER TABLE projects ADD COLUMN IF NOT EXISTS budget TEXT DEFAULT '';
		ALTER TABLE projects ADD COLUMN IF NOT EXISTS requirements TEXT DEFAULT '';
		ALTER TABLE projects ADD COLUMN IF NOT EXISTS delivery_date TIMESTAMP WITH TIME ZONE;
		ALTER TABLE projects ADD COLUMN IF NOT EXISTS assigned_to BIGINT REFERENCES users(id) ON DELETE SET NULL;
		ALTER TABLE projects ADD COLUMN IF NOT EXISTS verification_phase INT DEFAULT 1 CHECK (verification_phase IN (1, 2, 3));
	`)
	if err != nil {
		log.Printf("warning: failed to apply startup schema constraints: %v", err)
	} else {
		log.Println("startup schema constraints applied successfully")
	}

	if cfg.DiscordWorkflowWebhook != "" {
		discord, err := notification.NewDiscordWorkflow(cfg.DiscordWorkflowWebhook, cfg.FrontendURL)
		if err != nil {
			slog.Error("Discord workflow notifications disabled", "error", err)
			cfg.DiscordWorkflowWebhook = ""
		} else {
			go discord.Run(ctx, pool)
		}
	}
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
