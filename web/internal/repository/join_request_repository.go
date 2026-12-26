package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"sort"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgconn"

	"bisa/internal/model"
)

const joinRequestColumns = `
	id::text,
	store_id::text,
	user_id::text,
	invite_id::text,
	status,
	requested_at,
	COALESCE(reviewed_by::text, ''),
	reviewed_at,
	COALESCE(decision_note, '')`

const joinRequestWithUserColumns = `
	store_join_requests.id::text,
	store_join_requests.store_id::text,
	store_join_requests.user_id::text,
	store_join_requests.invite_id::text,
	store_join_requests.status,
	store_join_requests.requested_at,
	COALESCE(store_join_requests.reviewed_by::text, ''),
	store_join_requests.reviewed_at,
	COALESCE(store_join_requests.decision_note, '')`

func scanJoinRequest(row rowScanner) (model.StoreJoinRequest, error) {
	var request model.StoreJoinRequest
	err := row.Scan(
		&request.ID,
		&request.StoreID,
		&request.UserID,
		&request.InviteID,
		&request.Status,
		&request.RequestedAt,
		&request.ReviewedBy,
		&request.ReviewedAt,
		&request.DecisionNote,
	)
	return request, err
}

func (r *InMemoryInviteRepository) RequestStaffJoin(ctx context.Context, code, email string, user model.User) (model.User, model.StoreJoinRequest, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	inviteID, ok := r.hashes[HashInviteCode(code)]
	if !ok {
		return model.User{}, model.StoreJoinRequest{}, ErrInviteNotFound
	}
	invite, ok := r.invites[inviteID]
	if !ok || !invite.Active(time.Now().UTC()) {
		return model.User{}, model.StoreJoinRequest{}, ErrInviteInactive
	}
	if invite.Email != "" && !strings.EqualFold(invite.Email, email) {
		return model.User{}, model.StoreJoinRequest{}, ErrInviteEmailMismatch
	}

	user.StoreID = invite.StoreID
	user.Email = strings.TrimSpace(email)
	user.Role = "pending"
	user.IsActive = true
	if user.ID == "" {
		user.ID = uuid.NewString()
	}
	if r.users != nil {
		created, err := r.users.Create(ctx, invite.StoreID, user)
		if err != nil {
			return model.User{}, model.StoreJoinRequest{}, err
		}
		user = created
	}

	now := time.Now().UTC()
	request := model.StoreJoinRequest{
		ID:          uuid.NewString(),
		StoreID:     invite.StoreID,
		UserID:      user.ID,
		InviteID:    invite.ID,
		Name:        user.Name,
		Email:       user.Email,
		Status:      "pending",
		RequestedAt: now,
	}
	invite.UsesCount++
	r.invites[invite.ID] = invite
	r.joinRequests[request.ID] = request
	return user, request, nil
}

func (r *InMemoryInviteRepository) FindJoinRequestByUser(_ context.Context, storeID, userID string) (model.StoreJoinRequest, bool, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	for _, request := range r.joinRequests {
		if request.StoreID == storeID && request.UserID == userID {
			return request, true, nil
		}
	}
	return model.StoreJoinRequest{}, false, nil
}

func (r *InMemoryInviteRepository) ListPendingJoinRequests(_ context.Context, storeID string) ([]model.StoreJoinRequest, error) {
	if storeID == "" {
		return nil, ErrStoreIDRequired
	}
	r.mu.RLock()
	defer r.mu.RUnlock()
	requests := make([]model.StoreJoinRequest, 0)
	for _, request := range r.joinRequests {
		if request.StoreID == storeID && request.Status == "pending" {
			requests = append(requests, request)
		}
	}
	sort.Slice(requests, func(i, j int) bool {
		return requests[i].RequestedAt.Before(requests[j].RequestedAt)
	})
	return requests, nil
}

func (r *InMemoryInviteRepository) ReviewJoinRequest(ctx context.Context, storeID, requestID, reviewerID, roleID string, approve bool, note string) (model.StoreJoinRequest, bool, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	request, ok := r.joinRequests[requestID]
	if !ok || request.StoreID != storeID {
		return model.StoreJoinRequest{}, false, nil
	}
	if request.Status != "pending" {
		return model.StoreJoinRequest{}, false, ErrJoinRequestDecided
	}
	if approve {
		if roleID == "" || r.roles == nil || r.users == nil {
			return model.StoreJoinRequest{}, false, errors.New("staff role is unavailable")
		}
		user, found, err := r.users.FindByID(ctx, storeID, request.UserID)
		if err != nil {
			return model.StoreJoinRequest{}, false, err
		}
		if !found {
			return model.StoreJoinRequest{}, false, ErrJoinRequestNotFound
		}
		user.Role = "staff"
		if _, updated, err := r.users.Update(ctx, storeID, user); err != nil || !updated {
			if err != nil {
				return model.StoreJoinRequest{}, false, err
			}
			return model.StoreJoinRequest{}, false, ErrJoinRequestNotFound
		}
		if err := r.roles.Assign(ctx, storeID, request.UserID, roleID, reviewerID); err != nil {
			return model.StoreJoinRequest{}, false, err
		}
		request.Status = "approved"
	} else {
		request.Status = "rejected"
	}
	now := time.Now().UTC()
	request.ReviewedBy = reviewerID
	request.ReviewedAt = &now
	request.DecisionNote = strings.TrimSpace(note)
	r.joinRequests[requestID] = request
	return request, true, nil
}

func (r *PostgresInviteRepository) RequestStaffJoin(ctx context.Context, code, email string, user model.User) (model.User, model.StoreJoinRequest, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return model.User{}, model.StoreJoinRequest{}, fmt.Errorf("begin staff join request tx: %w", err)
	}
	defer tx.Rollback()

	invite, err := scanInvite(tx.QueryRowContext(ctx, `
		SELECT `+inviteColumns+`
		FROM store_invites
		WHERE code_hash = $1
		FOR UPDATE`, []byte(HashInviteCode(code))))
	if errors.Is(err, sql.ErrNoRows) {
		return model.User{}, model.StoreJoinRequest{}, ErrInviteNotFound
	}
	if err != nil {
		return model.User{}, model.StoreJoinRequest{}, fmt.Errorf("find invite for join request: %w", err)
	}
	if !invite.Active(time.Now().UTC()) {
		return model.User{}, model.StoreJoinRequest{}, ErrInviteInactive
	}
	if invite.Email != "" && !strings.EqualFold(invite.Email, email) {
		return model.User{}, model.StoreJoinRequest{}, ErrInviteEmailMismatch
	}

	user.StoreID = invite.StoreID
	user.Email = strings.TrimSpace(email)
	user.Role = "pending"
	user.IsActive = true
	created, err := scanUser(tx.QueryRowContext(ctx, `
		INSERT INTO users (store_id, email, password_hash, name, role, approval_pin_hash, is_active)
		VALUES ($1, $2, $3, $4, $5, NULLIF($6, ''), $7)
		RETURNING `+userColumns,
		user.StoreID, user.Email, user.PasswordHash, user.Name, user.Role, user.ApprovalPinHash, user.IsActive,
	))
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return model.User{}, model.StoreJoinRequest{}, ErrDuplicateEmail
		}
		return model.User{}, model.StoreJoinRequest{}, fmt.Errorf("create pending staff user: %w", err)
	}

	request, err := scanJoinRequest(tx.QueryRowContext(ctx, `
		INSERT INTO store_join_requests (store_id, user_id, invite_id)
		VALUES ($1, $2, $3)
		RETURNING `+joinRequestColumns, invite.StoreID, created.ID, invite.ID))
	if err != nil {
		return model.User{}, model.StoreJoinRequest{}, fmt.Errorf("create staff join request: %w", err)
	}
	tag, err := tx.ExecContext(ctx, `
		UPDATE store_invites
		SET uses_count = uses_count + 1
		WHERE id = $1 AND revoked_at IS NULL AND expires_at > now() AND uses_count < max_uses`, invite.ID)
	if err != nil {
		return model.User{}, model.StoreJoinRequest{}, fmt.Errorf("consume staff invite: %w", err)
	}
	if affected, err := tag.RowsAffected(); err == nil && affected == 0 {
		return model.User{}, model.StoreJoinRequest{}, ErrInviteInactive
	}
	if err := tx.Commit(); err != nil {
		return model.User{}, model.StoreJoinRequest{}, fmt.Errorf("commit staff join request: %w", err)
	}
	request.Name = created.Name
	request.Email = created.Email
	return created, request, nil
}

func (r *PostgresInviteRepository) FindJoinRequestByUser(ctx context.Context, storeID, userID string) (model.StoreJoinRequest, bool, error) {
	request, err := scanJoinRequest(r.db.QueryRowContext(ctx, `
		SELECT `+joinRequestColumns+`
		FROM store_join_requests
		WHERE store_id = $1 AND user_id = $2`, storeID, userID))
	if errors.Is(err, sql.ErrNoRows) {
		return model.StoreJoinRequest{}, false, nil
	}
	if err != nil {
		return model.StoreJoinRequest{}, false, fmt.Errorf("find join request by user: %w", err)
	}
	return request, true, nil
}

func (r *PostgresInviteRepository) ListPendingJoinRequests(ctx context.Context, storeID string) ([]model.StoreJoinRequest, error) {
	if storeID == "" {
		return nil, ErrStoreIDRequired
	}
	rows, err := r.db.QueryContext(ctx, `
		SELECT `+joinRequestWithUserColumns+`, users.name, users.email
		FROM store_join_requests
		JOIN users ON users.store_id = store_join_requests.store_id AND users.id = store_join_requests.user_id
		WHERE store_join_requests.store_id = $1 AND store_join_requests.status = 'pending'
		ORDER BY store_join_requests.requested_at`, storeID)
	if err != nil {
		return nil, fmt.Errorf("list pending join requests: %w", err)
	}
	defer rows.Close()

	requests := make([]model.StoreJoinRequest, 0)
	for rows.Next() {
		request, err := scanJoinRequestWithUser(rows)
		if err != nil {
			return nil, fmt.Errorf("scan pending join request: %w", err)
		}
		requests = append(requests, request)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate pending join requests: %w", err)
	}
	return requests, nil
}

func scanJoinRequestWithUser(row rowScanner) (model.StoreJoinRequest, error) {
	var request model.StoreJoinRequest
	err := row.Scan(
		&request.ID,
		&request.StoreID,
		&request.UserID,
		&request.InviteID,
		&request.Status,
		&request.RequestedAt,
		&request.ReviewedBy,
		&request.ReviewedAt,
		&request.DecisionNote,
		&request.Name,
		&request.Email,
	)
	return request, err
}

func (r *PostgresInviteRepository) ReviewJoinRequest(ctx context.Context, storeID, requestID, reviewerID, roleID string, approve bool, note string) (model.StoreJoinRequest, bool, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return model.StoreJoinRequest{}, false, fmt.Errorf("begin review join request tx: %w", err)
	}
	defer tx.Rollback()

	request, err := scanJoinRequest(tx.QueryRowContext(ctx, `
		SELECT `+joinRequestColumns+`
		FROM store_join_requests
		WHERE store_id = $1 AND id = $2
		FOR UPDATE`, storeID, requestID))
	if errors.Is(err, sql.ErrNoRows) {
		return model.StoreJoinRequest{}, false, nil
	}
	if err != nil {
		return model.StoreJoinRequest{}, false, fmt.Errorf("find join request for review: %w", err)
	}
	if request.Status != "pending" {
		return model.StoreJoinRequest{}, false, ErrJoinRequestDecided
	}

	status := "rejected"
	if approve {
		if roleID == "" {
			return model.StoreJoinRequest{}, false, errors.New("staff role is unavailable")
		}
		status = "approved"
		if _, err := tx.ExecContext(ctx, `UPDATE users SET role = 'staff', updated_at = now() WHERE store_id = $1 AND id = $2`, storeID, request.UserID); err != nil {
			return model.StoreJoinRequest{}, false, fmt.Errorf("activate approved staff role: %w", err)
		}
		if _, err := tx.ExecContext(ctx, `
			INSERT INTO store_user_roles (store_id, user_id, role_id, assigned_by)
			VALUES ($1, $2, $3, $4)
			ON CONFLICT (store_id, user_id) DO UPDATE
			SET role_id = EXCLUDED.role_id, assigned_by = EXCLUDED.assigned_by, assigned_at = now()`,
			storeID, request.UserID, roleID, reviewerID); err != nil {
			return model.StoreJoinRequest{}, false, fmt.Errorf("assign approved staff role: %w", err)
		}
	}

	request, err = scanJoinRequest(tx.QueryRowContext(ctx, `
		UPDATE store_join_requests
		SET status = $3, reviewed_by = $4, reviewed_at = now(), decision_note = NULLIF($5, '')
		WHERE store_id = $1 AND id = $2 AND status = 'pending'
		RETURNING `+joinRequestColumns, storeID, requestID, status, reviewerID, strings.TrimSpace(note)))
	if err != nil {
		return model.StoreJoinRequest{}, false, fmt.Errorf("save join request decision: %w", err)
	}
	if err := tx.QueryRowContext(ctx, `
		SELECT name, email FROM users WHERE store_id = $1 AND id = $2`, storeID, request.UserID).Scan(&request.Name, &request.Email); err != nil {
		return model.StoreJoinRequest{}, false, fmt.Errorf("load reviewed join user: %w", err)
	}
	if err := tx.Commit(); err != nil {
		return model.StoreJoinRequest{}, false, fmt.Errorf("commit join request decision: %w", err)
	}
	return request, true, nil
}
