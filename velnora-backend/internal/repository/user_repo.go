// Package repository contains concrete PostgreSQL implementations of all domain
// repository interfaces. Each function maps 1:1 to a domain.XxxRepository method.
package repository

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/velnora/velnora-backend/internal/domain"
)

// UserRepo implements domain.UserRepository using PostgreSQL.
type UserRepo struct{ pool *pgxpool.Pool }

// NewUserRepo creates a UserRepo backed by the given connection pool.
func NewUserRepo(pool *pgxpool.Pool) *UserRepo { return &UserRepo{pool: pool} }

func (r *UserRepo) CreateUser(ctx context.Context, u *domain.User) error {
	row := r.pool.QueryRow(ctx, `
		INSERT INTO users (email, password_hash, role, name)
		VALUES ($1, $2, $3, $4)
		RETURNING id, created_at
	`, u.Email, u.PasswordHash, u.Role, u.Name)
	err := row.Scan(&u.ID, &u.CreatedAt)
	var constraint *pgconn.PgError
	if errors.As(err, &constraint) && constraint.Code == "23505" && constraint.ConstraintName == "users_email_key" {
		return domain.ErrEmailInUse
	}
	return err
}

func (r *UserRepo) IssuePasswordReset(ctx context.Context, email string, hash []byte) (bool, error) {
	tag, err := r.pool.Exec(ctx, `
		UPDATE users SET password_reset_hash = $2,
			password_reset_expires_at = now() + interval '30 minutes',
			password_reset_requested_at = now()
		WHERE email = $1 AND removed_at IS NULL AND (password_reset_requested_at IS NULL OR
			password_reset_requested_at <= now() - interval '1 minute')`, email, hash)
	return tag.RowsAffected() == 1, err
}

func (r *UserRepo) PasswordResetExists(ctx context.Context, hash []byte) (bool, error) {
	var exists bool
	err := r.pool.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM users
		WHERE password_reset_hash = $1 AND password_reset_expires_at > now())`, hash).Scan(&exists)
	return exists, err
}

func (r *UserRepo) ConsumePasswordReset(ctx context.Context, hash []byte, passwordHash string) (bool, error) {
	tag, err := r.pool.Exec(ctx, `UPDATE users SET password_hash = $2, must_reset_password = false,
		password_reset_hash = NULL, password_reset_expires_at = NULL
		WHERE password_reset_hash = $1 AND password_reset_expires_at > now()`, hash, passwordHash)
	return tag.RowsAffected() == 1, err
}

func (r *UserRepo) UpdateOwnPassword(ctx context.Context, id int64, previous, next string) (bool, error) {
	tag, err := r.pool.Exec(ctx, `UPDATE users SET password_hash = $3,
		password_reset_hash = NULL, password_reset_expires_at = NULL
		WHERE id = $1 AND password_hash = $2`, id, previous, next)
	return tag.RowsAffected() == 1, err
}

func (r *UserRepo) UpdateProfile(ctx context.Context, id int64, update domain.UserProfileUpdate) (*domain.User, error) {
	user := &domain.User{ID: id}
	err := r.pool.QueryRow(ctx, `UPDATE users SET name = COALESCE($2, name),
		company = COALESCE($3, company), phone = COALESCE($4, phone), avatar = COALESCE($5, avatar)
		WHERE id = $1
		RETURNING email, role, COALESCE(name, ''), COALESCE(company, ''), COALESCE(phone, ''),
			COALESCE(avatar, ''), created_at`, id, update.Name, update.Company, update.Phone, update.Avatar).
		Scan(&user.Email, &user.Role, &user.Name, &user.Company, &user.Phone, &user.Avatar, &user.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, domain.ErrUserNotFound
	}
	return user, err
}

func (r *UserRepo) GetUserByEmail(ctx context.Context, email string) (*domain.User, error) {
	u := &domain.User{}
	err := r.pool.QueryRow(ctx, `
		SELECT id, email, password_hash, role, COALESCE(name, ''), created_at
		FROM users WHERE email = $1 AND removed_at IS NULL
	`, email).Scan(&u.ID, &u.Email, &u.PasswordHash, &u.Role, &u.Name, &u.CreatedAt)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, domain.ErrUserNotFound
		}
		return nil, fmt.Errorf("get user by email: %w", err)
	}
	return u, nil
}

func (r *UserRepo) GetUserByID(ctx context.Context, id int64) (*domain.User, error) {
	u := &domain.User{}
	err := r.pool.QueryRow(ctx, `
		SELECT id, email, password_hash, role, COALESCE(name, ''), created_at,
			COALESCE(company, ''), COALESCE(phone, ''), COALESCE(avatar, '')
		FROM users WHERE id = $1 AND removed_at IS NULL
	`, id).Scan(&u.ID, &u.Email, &u.PasswordHash, &u.Role, &u.Name, &u.CreatedAt, &u.Company, &u.Phone, &u.Avatar)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, domain.ErrUserNotFound
		}
		return nil, fmt.Errorf("get user by id: %w", err)
	}
	return u, nil
}

func (r *UserRepo) ListUsers(ctx context.Context) ([]*domain.User, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, email, password_hash, role, name, created_at
		FROM users WHERE removed_at IS NULL ORDER BY created_at DESC
	`)
	if err != nil {
		return nil, fmt.Errorf("query users: %w", err)
	}
	defer rows.Close()
	var out []*domain.User
	for rows.Next() {
		u := &domain.User{}
		if err := rows.Scan(&u.ID, &u.Email, &u.PasswordHash, &u.Role, &u.Name, &u.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan user: %w", err)
		}
		out = append(out, u)
	}
	return out, rows.Err()
}

func (r *UserRepo) RemoveTeamMember(ctx context.Context, id int64) (bool, error) {
	result, err := r.pool.Exec(ctx, `UPDATE users SET removed_at = now(),
		password_reset_hash = NULL, password_reset_expires_at = NULL
		WHERE id = $1 AND role IN ('team', 'employee') AND removed_at IS NULL
		AND manager_id IS NULL
		AND NOT EXISTS (SELECT 1 FROM users WHERE manager_id=$1 AND removed_at IS NULL)
		AND NOT EXISTS (SELECT 1 FROM assignment_phases WHERE owner_id=$1)
		AND NOT EXISTS (SELECT 1 FROM staff_roles WHERE lead_id=$1)`, id)
	return err == nil && result.RowsAffected() != 0, err
}

func (r *UserRepo) ActiveRole(ctx context.Context, id int64) (string, error) {
	var role string
	err := r.pool.QueryRow(ctx, `SELECT role FROM users WHERE id = $1 AND removed_at IS NULL`, id).Scan(&role)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", nil
	}
	return role, err
}
