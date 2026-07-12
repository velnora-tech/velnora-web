package config

import (
    "errors"
    "os"
)

// Config holds environment configuration values
type Config struct {
    DatabaseURL string
    JWTSecret   string
    Port        string
    S3Bucket    string
}

// LoadConfig loads required configuration from environment variables.
func LoadConfig() (*Config, error) {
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
    return &Config{DatabaseURL: db, JWTSecret: jwt, Port: port, S3Bucket: s3}, nil
}
