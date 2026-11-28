package config

import (
	"bufio"
	"errors"
	"os"
	"strconv"
	"strings"
)

// Config holds environment configuration values
type Config struct {
	BetterStackSourceToken string
	OtelOTLPEndpoint       string
	OtelOTLPHeaders        string
	ServiceName            string
	Environment            string
	DatabaseURL            string
	JWTSecret              string
	Port                   string
	S3Bucket               string
	AdminEmail             string
	AdminPassword          string
	SuperAdminUserID       int64
	FrontendURL            string
	TurnstileSecretKey     string
	TurnstileAllowedHosts  string
	ResendAPIKey           string
	ResendFrom             string
	SupabaseURL            string
	SupabaseKey            string
	DiscordWorkflowWebhook string
}

// LoadConfig loads required configuration from environment variables,
// loading a local .env file first if it exists.
func LoadConfig() (*Config, error) {
	// Try loading .env file if it exists
	if file, err := os.Open(".env"); err == nil {
		defer file.Close()
		scanner := bufio.NewScanner(file)
		for scanner.Scan() {
			line := strings.TrimSpace(scanner.Text())
			if line == "" || strings.HasPrefix(line, "#") {
				continue
			}
			parts := strings.SplitN(line, "=", 2)
			if len(parts) == 2 {
				key := strings.TrimSpace(parts[0])
				val := strings.TrimSpace(parts[1])
				// Strip quotes if present
				if (strings.HasPrefix(val, "\"") && strings.HasSuffix(val, "\"")) ||
					(strings.HasPrefix(val, "'") && strings.HasSuffix(val, "'")) {
					val = val[1 : len(val)-1]
				}
				if os.Getenv(key) == "" {
					os.Setenv(key, val)
				}
			}
		}
	}

	db := os.Getenv("DATABASE_URL")
	if db == "" {
		return nil, errors.New("DATABASE_URL not set")
	}
	jwt := os.Getenv("JWT_SECRET")
	if jwt == "" {
		return nil, errors.New("JWT_SECRET not set")
	}
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	s3 := os.Getenv("S3_BUCKET")
	adminEmail := os.Getenv("ADMIN_EMAIL")
	adminPassword := os.Getenv("ADMIN_PASSWORD")
	var superAdminUserID int64
	if raw := strings.TrimSpace(os.Getenv("SUPER_ADMIN_USER_ID")); raw != "" {
		id, err := strconv.ParseInt(raw, 10, 64)
		if err != nil || id <= 0 {
			return nil, errors.New("SUPER_ADMIN_USER_ID must be a positive database user ID")
		}
		superAdminUserID = id
	}
	frontendURL := os.Getenv("FRONTEND_URL")
	if frontendURL == "" {
		frontendURL = "https://velnora.studio"
	}
	resendFrom := os.Getenv("RESEND_FROM_EMAIL")
	if resendFrom == "" {
		resendFrom = "VELNORA <hello@velnora.studio>"
	}
	return &Config{
		BetterStackSourceToken: os.Getenv("BETTERSTACK_SOURCE_TOKEN"),
		OtelOTLPEndpoint:       os.Getenv("OTEL_EXPORTER_OTLP_ENDPOINT"),
		OtelOTLPHeaders:        os.Getenv("OTEL_EXPORTER_OTLP_HEADERS"),
		ServiceName:            os.Getenv("SERVICE_NAME"),
		Environment:            os.Getenv("ENVIRONMENT"),
		DatabaseURL:            db,
		JWTSecret:              jwt,
		Port:                   port,
		S3Bucket:               s3,
		AdminEmail:             adminEmail,
		AdminPassword:          adminPassword,
		SuperAdminUserID:       superAdminUserID,
		FrontendURL:            frontendURL,
		TurnstileSecretKey:     os.Getenv("TURNSTILE_SECRET_KEY"),
		TurnstileAllowedHosts:  os.Getenv("TURNSTILE_ALLOWED_HOSTNAMES"),
		ResendAPIKey:           os.Getenv("RESEND_API_KEY"),
		ResendFrom:             resendFrom,
		SupabaseURL:            os.Getenv("SUPABASE_URL"),
		SupabaseKey:            os.Getenv("SUPABASE_PUBLISHABLE_KEY"),
		DiscordWorkflowWebhook: strings.TrimSpace(os.Getenv("DISCORD_WORKFLOW_WEBHOOK_URL")),
	}, nil
}
