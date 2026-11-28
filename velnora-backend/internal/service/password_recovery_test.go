package service

import (
	"bytes"
	"context"
	"errors"
	"net/url"
	"testing"
	"time"

	"golang.org/x/crypto/bcrypt"
)

type recoveryStore struct {
	tokenHash    []byte
	passwordHash string
}

func (r *recoveryStore) IssuePasswordReset(_ context.Context, email string, hash []byte) (bool, error) {
	if email != "client@example.invalid" {
		return false, nil
	}
	r.tokenHash = hash
	return true, nil
}

func (r *recoveryStore) PasswordResetExists(_ context.Context, hash []byte) (bool, error) {
	return bytes.Equal(r.tokenHash, hash), nil
}

func (r *recoveryStore) ConsumePasswordReset(ctx context.Context, hash []byte, passwordHash string) (bool, error) {
	valid, _ := r.PasswordResetExists(ctx, hash)
	if !valid {
		return false, nil
	}
	r.tokenHash, r.passwordHash = nil, passwordHash
	return true, nil
}

func TestPasswordRecoveryUsesSingleUseLink(t *testing.T) {
	ctx := context.Background()
	store := &recoveryStore{}
	outbox := make(chan string, 1)
	recovery := NewPasswordRecovery(store, "https://app.example.invalid", func(_ context.Context, _ string, link string) error {
		outbox <- link
		return nil
	})
	if err := recovery.Request(ctx, "client@example.invalid"); err != nil {
		t.Fatal(err)
	}

	var rawLink string
	select {
	case rawLink = <-outbox:
	case <-time.After(time.Second):
		t.Fatal("no recovery email was generated")
	}
	link, err := url.Parse(rawLink)
	if err != nil || link.Host != "app.example.invalid" || link.Path != "/auth/reset-password" {
		t.Fatal("recovery link does not point to the configured app")
	}
	token := link.Query().Get("token")
	if err := recovery.Reset(ctx, token, "Example-test-password"); err != nil {
		t.Fatal(err)
	}
	if err := bcrypt.CompareHashAndPassword([]byte(store.passwordHash), []byte("Example-test-password")); err != nil {
		t.Fatal(err)
	}
	if err := recovery.Reset(ctx, token, "Another-test-password"); !errors.Is(err, ErrInvalidResetLink) {
		t.Fatal("a consumed token was accepted")
	}
}
