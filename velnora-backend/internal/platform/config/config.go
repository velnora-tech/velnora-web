package config

import (
	"bufio"
	"errors"
	"os"
	"strings"
)

// Config holds environment configuration values
type Config struct {
	DatabaseURL   string
	JWTSecret     string
	Port          string
	S3Bucket      string
	AdminEmail    string
	AdminPassword string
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
	return &Config{
		DatabaseURL:   db,
		JWTSecret:     jwt,
		Port:          port,
		S3Bucket:      s3,
		AdminEmail:    adminEmail,
		AdminPassword: adminPassword,
	}, nil
}
