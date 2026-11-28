package db

import (
	"context"
	"log"
	"os"
	"path/filepath"
	"sort"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
)

// AutoMigrate runs any pending database migrations found in the ./migrations directory.
func AutoMigrate(ctx context.Context, pool *pgxpool.Pool) error {
	// 1. Create tracking table if it doesn't exist
	_, err := pool.Exec(ctx, `
		CREATE TABLE IF NOT EXISTS schema_migrations (
			version TEXT PRIMARY KEY,
			applied_at TIMESTAMP WITH TIME ZONE DEFAULT now()
		);
	`)
	if err != nil {
		return err
	}

	// 2. Read migration files
	files, err := os.ReadDir("migrations")
	if err != nil {
		// If migrations directory is not found, log warning and skip
		log.Printf("warning: migrations directory not found: %v", err)
		return nil
	}

	var upMigrations []string
	for _, f := range files {
		if !f.IsDir() && strings.HasSuffix(f.Name(), ".up.sql") {
			upMigrations = append(upMigrations, f.Name())
		}
	}
	sort.Strings(upMigrations)

	// 3. Apply each migration if not already applied
	for _, filename := range upMigrations {
		var exists bool
		err = pool.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM schema_migrations WHERE version = $1)", filename).Scan(&exists)
		if err != nil {
			return err
		}

		if exists {
			continue
		}

		log.Printf("Applying database migration: %s...", filename)
		path := filepath.Join("migrations", filename)
		content, err := os.ReadFile(path)
		if err != nil {
			return err
		}

		// Run migration within a transaction
		tx, err := pool.Begin(ctx)
		if err != nil {
			return err
		}
		defer tx.Rollback(ctx)

		_, err = tx.Exec(ctx, string(content))
		if err != nil {
			return err
		}

		_, err = tx.Exec(ctx, "INSERT INTO schema_migrations (version) VALUES ($1)", filename)
		if err != nil {
			return err
		}

		err = tx.Commit(ctx)
		if err != nil {
			return err
		}
		log.Printf("Successfully applied database migration: %s", filename)
	}

	return nil
}
