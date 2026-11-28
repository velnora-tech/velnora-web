package service

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"errors"
	"log/slog"
	"net/url"
	"time"

	"golang.org/x/crypto/bcrypt"
)

var (
	ErrRecoveryUnavailable = errors.New("password recovery is temporarily unavailable")
	ErrInvalidResetLink    = errors.New("this password reset link is invalid or has expired")
	ErrPasswordLength      = errors.New("password must be at least 8 characters and at most 72 bytes")
)

type PasswordRecoveryRepository interface {
	IssuePasswordReset(context.Context, string, []byte) (bool, error)
	PasswordResetExists(context.Context, []byte) (bool, error)
	ConsumePasswordReset(context.Context, []byte, string) (bool, error)
}

type PasswordRecovery struct {
	repo PasswordRecoveryRepository
	link *url.URL
	send func(context.Context, string, string) error
}

func NewPasswordRecovery(repo PasswordRecoveryRepository, siteURL string, send func(context.Context, string, string) error) *PasswordRecovery {
	origin, err := url.Parse(siteURL)
	if err != nil || origin.Hostname() == "" || origin.User != nil {
		return &PasswordRecovery{repo: repo}
	}
	local := origin.Hostname() == "localhost" || origin.Hostname() == "127.0.0.1" || origin.Hostname() == "::1"
	if origin.Scheme != "https" && !(local && origin.Scheme == "http") {
		return &PasswordRecovery{repo: repo}
	}
	link := origin.ResolveReference(&url.URL{Path: "/auth/reset-password"})
	return &PasswordRecovery{repo: repo, link: link, send: send}
}

func (s *PasswordRecovery) Request(ctx context.Context, email string) error {
	if s.link == nil || s.send == nil {
		return ErrRecoveryUnavailable
	}
	var randomBytes [32]byte
	if _, err := rand.Read(randomBytes[:]); err != nil {
		return err
	}
	token := base64.RawURLEncoding.EncodeToString(randomBytes[:])
	hash := sha256.Sum256([]byte(token))
	issued, err := s.repo.IssuePasswordReset(ctx, email, hash[:])
	if err != nil || !issued {
		return err
	}

	link := *s.link
	link.RawQuery = url.Values{"token": {token}}.Encode()
	go func() {
		sendContext, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		if err := s.send(sendContext, email, link.String()); err != nil {
			slog.Error("password reset email delivery failed", "error", err)
		}
	}()
	return nil
}

func (s *PasswordRecovery) Reset(ctx context.Context, token, password string) error {
	if err := ValidatePassword(password); err != nil {
		return err
	}
	decoded, err := base64.RawURLEncoding.DecodeString(token)
	if err != nil || len(decoded) != 32 {
		return ErrInvalidResetLink
	}
	hash := sha256.Sum256([]byte(token))
	valid, err := s.repo.PasswordResetExists(ctx, hash[:])
	if err != nil {
		return err
	}
	if !valid {
		return ErrInvalidResetLink
	}

	passwordHash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	updated, err := s.repo.ConsumePasswordReset(ctx, hash[:], string(passwordHash))
	if err == nil && !updated {
		return ErrInvalidResetLink
	}
	return err
}

func ValidatePassword(password string) error {
	if len([]rune(password)) < 8 || len(password) > 72 {
		return ErrPasswordLength
	}
	return nil
}
