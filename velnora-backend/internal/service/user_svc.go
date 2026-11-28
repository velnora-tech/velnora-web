package service

import (
	"context"
	"crypto/rand"
	"encoding/base64"
	"errors"
	"fmt"
	"slices"
	"strconv"
	"strings"
	"time"

	jwt "github.com/golang-jwt/jwt/v4"
	"github.com/velnora/velnora-backend/internal/domain"
	"golang.org/x/crypto/bcrypt"
)

type UserSvc struct {
	repo          domain.UserRepository
	projectSvc    domain.ProjectService
	jwtSecret     string
	adminEmail    string
	adminPassword string
}

func NewUserSvc(repo domain.UserRepository, projectSvc domain.ProjectService, jwtSecret, adminEmail, adminPassword string) *UserSvc {
	return &UserSvc{
		repo:          repo,
		projectSvc:    projectSvc,
		jwtSecret:     jwtSecret,
		adminEmail:    adminEmail,
		adminPassword: adminPassword,
	}
}

func (s *UserSvc) Signup(ctx context.Context, email, password, name, role string) (*domain.User, error) {
	if email == "" || password == "" {
		return nil, errors.New("email and password required")
	}
	if err := ValidatePassword(password); err != nil {
		return nil, err
	}
	hashed, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return nil, fmt.Errorf("hash password: %w", err)
	}
	u := &domain.User{Email: email, PasswordHash: string(hashed), Name: name, Role: role}
	if err := s.repo.CreateUser(ctx, u); err != nil {
		return nil, fmt.Errorf("create user: %w", err)
	}

	// Auto-create a default project for new clients
	if u.Role == "client" && s.projectSvc != nil {
		projectName := fmt.Sprintf("%s Growth Campaign", u.Name)
		if _, err := s.projectSvc.CreateProject(ctx, u.ID, projectName, "", "", nil); err != nil {
			fmt.Printf("UserSvc.Signup: warning: failed to auto-create project: %v\n", err)
		}
	}

	return u, nil
}

func (s *UserSvc) UpdateProfile(ctx context.Context, id int64, update domain.UserProfileUpdate) (*domain.User, error) {
	return s.repo.UpdateProfile(ctx, id, update)
}

func (s *UserSvc) ChangePassword(ctx context.Context, id int64, current, next string) error {
	if err := ValidatePassword(next); err != nil {
		return err
	}
	user, err := s.repo.GetUserByID(ctx, id)
	if err != nil {
		return err
	}
	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(current)); err != nil {
		return domain.ErrInvalidCurrentPassword
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(next), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	updated, err := s.repo.UpdateOwnPassword(ctx, id, user.PasswordHash, string(hash))
	if err == nil && !updated {
		return domain.ErrInvalidCurrentPassword
	}
	return err
}

func (s *UserSvc) Login(ctx context.Context, email, password string) (string, error) {
	// Check hardcoded admin credentials first
	if s.adminEmail != "" && s.adminPassword != "" && email == s.adminEmail && password == s.adminPassword {
		claims := jwt.MapClaims{
			"sub":  "0", // Admin has ID 0
			"role": "admin",
			"exp":  time.Now().Add(24 * time.Hour).Unix(),
		}
		token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
		signed, err := token.SignedString([]byte(s.jwtSecret))
		if err != nil {
			return "", fmt.Errorf("sign admin token: %w", err)
		}
		return signed, nil
	}

	u, err := s.repo.GetUserByEmail(ctx, email)
	if err != nil {
		return "", fmt.Errorf("get user: %w", err)
	}
	if err := bcrypt.CompareHashAndPassword([]byte(u.PasswordHash), []byte(password)); err != nil {
		return "", errors.New("invalid credentials")
	}
	return s.issueToken(u)
}

func (s *UserSvc) SyncProviderUser(ctx context.Context, email, name string) (string, error) {
	if strings.EqualFold(email, s.adminEmail) {
		return "", domain.ErrProviderAccount
	}
	user, err := s.repo.GetUserByEmail(ctx, email)
	if errors.Is(err, domain.ErrUserNotFound) {
		if name == "" {
			name, _, _ = strings.Cut(email, "@")
		}
		var randomPassword [32]byte
		if _, err = rand.Read(randomPassword[:]); err != nil {
			return "", err
		}
		user, err = s.Signup(ctx, email, base64.RawURLEncoding.EncodeToString(randomPassword[:]), name, "client")
		if errors.Is(err, domain.ErrEmailInUse) {
			user, err = s.repo.GetUserByEmail(ctx, email)
		}
	}
	if err != nil {
		return "", err
	}
	if user.Role != "client" {
		return "", domain.ErrProviderAccount
	}
	return s.issueToken(user)
}

func (s *UserSvc) issueToken(u *domain.User) (string, error) {
	claims := jwt.MapClaims{
		"sub":  strconv.FormatInt(u.ID, 10),
		"role": u.Role,
		"exp":  time.Now().Add(24 * time.Hour).Unix(),
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	signed, err := token.SignedString([]byte(s.jwtSecret))
	if err != nil {
		return "", fmt.Errorf("sign token: %w", err)
	}
	return signed, nil
}

func (s *UserSvc) Me(ctx context.Context, id int64) (*domain.User, error) {
	if id == 0 {
		return &domain.User{
			ID:        0,
			Email:     s.adminEmail,
			Name:      "Velnora Administrator",
			Role:      "admin",
			CreatedAt: time.Now(),
		}, nil
	}
	return s.repo.GetUserByID(ctx, id)
}

func (s *UserSvc) ListUsers(ctx context.Context) ([]*domain.User, error) {
	users, err := s.repo.ListUsers(ctx)
	if err != nil {
		return nil, err
	}
	if s.adminEmail == "" || s.adminPassword == "" {
		return slices.DeleteFunc(users, func(user *domain.User) bool { return user.ID == 0 }), nil
	}
	for _, user := range users {
		if user.ID == 0 {
			return users, nil
		}
	}

	// Include the configured legacy login when it has no database row.
	adminUser := &domain.User{
		ID:        0,
		Email:     s.adminEmail,
		Name:      "Velnora Administrator",
		Role:      "admin",
		CreatedAt: time.Now(),
	}
	return append(users, adminUser), nil
}

func (s *UserSvc) RemoveTeamMember(ctx context.Context, id int64) (bool, error) {
	return s.repo.RemoveTeamMember(ctx, id)
}

var _ domain.UserService = (*UserSvc)(nil)
