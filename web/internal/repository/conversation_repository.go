package repository

import (
	"context"
	"database/sql"
	"errors"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/google/uuid"

	"bisa/internal/model"
)

var (
	ErrChatConversationNotFound = errors.New("chat conversation not found")
	ErrChatMessageNotFound      = errors.New("chat message not found")
)

// ConversationRepository stores chat history per account so the same account
// sees the same conversations and messages across devices.
type ConversationRepository interface {
	ListConversations(ctx context.Context, storeID, userID string) ([]model.ChatConversation, error)
	CreateConversation(ctx context.Context, storeID, userID, title string) (model.ChatConversation, error)
	DeleteConversation(ctx context.Context, storeID, userID, id string) error
	ListMessages(ctx context.Context, storeID, userID, conversationID string) ([]model.ChatMessage, error)
	AddMessage(ctx context.Context, storeID, userID, conversationID, role, content, metadata string) (model.ChatMessage, error)
	SetFeedback(ctx context.Context, storeID, userID, conversationID, content, feedback string) error
	// FeedbackExamples returns the newest rated assistant answers in a store,
	// together with the user question each one answered.
	FeedbackExamples(ctx context.Context, storeID string, limit int) ([]model.ChatFeedbackExample, error)
}

type InMemoryConversationRepository struct {
	mu            sync.RWMutex
	conversations map[string][]model.ChatConversation
	messages      map[string][]model.ChatMessage
}

func NewInMemoryConversationRepository() *InMemoryConversationRepository {
	return &InMemoryConversationRepository{
		conversations: make(map[string][]model.ChatConversation),
		messages:      make(map[string][]model.ChatMessage),
	}
}

func ownerKey(storeID, userID string) string {
	return storeID + "/" + userID
}

func (r *InMemoryConversationRepository) ListConversations(_ context.Context, storeID, userID string) ([]model.ChatConversation, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	list := append([]model.ChatConversation(nil), r.conversations[ownerKey(storeID, userID)]...)
	sort.Slice(list, func(i, j int) bool {
		if list[i].UpdatedAt.Equal(list[j].UpdatedAt) {
			return list[i].CreatedAt.After(list[j].CreatedAt)
		}
		return list[i].UpdatedAt.After(list[j].UpdatedAt)
	})
	return list, nil
}

func (r *InMemoryConversationRepository) CreateConversation(_ context.Context, storeID, userID, title string) (model.ChatConversation, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	now := time.Now().UTC()
	conv := model.ChatConversation{
		ID:        uuid.NewString(),
		Title:     title,
		CreatedAt: now,
		UpdatedAt: now,
	}
	key := ownerKey(storeID, userID)
	r.conversations[key] = append(r.conversations[key], conv)
	return conv, nil
}

func (r *InMemoryConversationRepository) DeleteConversation(_ context.Context, storeID, userID, id string) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	key := ownerKey(storeID, userID)
	list := r.conversations[key]
	for i, conv := range list {
		if conv.ID == id {
			r.conversations[key] = append(list[:i], list[i+1:]...)
			delete(r.messages, key+"/"+id)
			return nil
		}
	}
	return ErrChatConversationNotFound
}

func (r *InMemoryConversationRepository) hasConversationLocked(storeID, userID, id string) (string, bool) {
	key := ownerKey(storeID, userID)
	for _, conv := range r.conversations[key] {
		if conv.ID == id {
			return key, true
		}
	}
	return key, false
}

func (r *InMemoryConversationRepository) ListMessages(_ context.Context, storeID, userID, conversationID string) ([]model.ChatMessage, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	if _, ok := r.hasConversationLocked(storeID, userID, conversationID); !ok {
		return nil, ErrChatConversationNotFound
	}
	list := append([]model.ChatMessage(nil), r.messages[ownerKey(storeID, userID)+"/"+conversationID]...)
	sort.SliceStable(list, func(i, j int) bool {
		return list[i].CreatedAt.Before(list[j].CreatedAt)
	})
	return list, nil
}

func (r *InMemoryConversationRepository) AddMessage(_ context.Context, storeID, userID, conversationID, role, content, metadata string) (model.ChatMessage, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	key, ok := r.hasConversationLocked(storeID, userID, conversationID)
	if !ok {
		return model.ChatMessage{}, ErrChatConversationNotFound
	}
	now := time.Now().UTC()
	msg := model.ChatMessage{
		ID:        uuid.NewString(),
		Role:      role,
		Content:   content,
		Metadata:  metadata,
		CreatedAt: now,
	}
	msgKey := key + "/" + conversationID
	r.messages[msgKey] = append(r.messages[msgKey], msg)
	list := r.conversations[key]
	for i := range list {
		if list[i].ID == conversationID {
			list[i].UpdatedAt = now
			break
		}
	}
	return msg, nil
}

func (r *InMemoryConversationRepository) SetFeedback(_ context.Context, storeID, userID, conversationID, content, feedback string) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	key, ok := r.hasConversationLocked(storeID, userID, conversationID)
	if !ok {
		return ErrChatConversationNotFound
	}
	msgKey := key + "/" + conversationID
	list := r.messages[msgKey]
	for i := len(list) - 1; i >= 0; i-- {
		if list[i].Role == "assistant" && list[i].Content == content {
			list[i].Feedback = feedback
			r.messages[msgKey] = list
			return nil
		}
	}
	return ErrChatMessageNotFound
}

func (r *InMemoryConversationRepository) FeedbackExamples(_ context.Context, storeID string, limit int) ([]model.ChatFeedbackExample, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	if limit <= 0 {
		limit = 20
	}
	type rated struct {
		example model.ChatFeedbackExample
		at      time.Time
	}
	all := make([]rated, 0)
	prefix := storeID + "/"
	for key, convs := range r.conversations {
		if !strings.HasPrefix(key, prefix) {
			continue
		}
		for _, conv := range convs {
			list := r.messages[key+"/"+conv.ID]
			for i, msg := range list {
				if msg.Role != "assistant" || msg.Feedback == "" {
					continue
				}
				question := ""
				for j := i - 1; j >= 0; j-- {
					if list[j].Role == "user" {
						question = list[j].Content
						break
					}
				}
				all = append(all, rated{
					example: model.ChatFeedbackExample{Question: question, Answer: msg.Content, Feedback: msg.Feedback},
					at:      msg.CreatedAt,
				})
			}
		}
	}
	sort.SliceStable(all, func(i, j int) bool {
		return all[i].at.After(all[j].at)
	})
	if len(all) > limit {
		all = all[:limit]
	}
	out := make([]model.ChatFeedbackExample, 0, len(all))
	for _, item := range all {
		out = append(out, item.example)
	}
	return out, nil
}

var _ ConversationRepository = (*InMemoryConversationRepository)(nil)

type PostgresConversationRepository struct {
	db *sql.DB
}

func NewPostgresConversationRepository(db *sql.DB) *PostgresConversationRepository {
	return &PostgresConversationRepository{db: db}
}

var _ ConversationRepository = (*PostgresConversationRepository)(nil)

func (r *PostgresConversationRepository) ListConversations(ctx context.Context, storeID, userID string) ([]model.ChatConversation, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT id::text, title, created_at, updated_at
		FROM chat_conversations
		WHERE store_id = $1 AND user_id = $2
		ORDER BY updated_at DESC, created_at DESC`, storeID, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]model.ChatConversation, 0)
	for rows.Next() {
		var conv model.ChatConversation
		if err := rows.Scan(&conv.ID, &conv.Title, &conv.CreatedAt, &conv.UpdatedAt); err != nil {
			return nil, err
		}
		out = append(out, conv)
	}
	return out, rows.Err()
}

func (r *PostgresConversationRepository) CreateConversation(ctx context.Context, storeID, userID, title string) (model.ChatConversation, error) {
	var conv model.ChatConversation
	err := r.db.QueryRowContext(ctx, `
		INSERT INTO chat_conversations (store_id, user_id, title)
		VALUES ($1, $2, $3)
		RETURNING id::text, title, created_at, updated_at`, storeID, userID, title).
		Scan(&conv.ID, &conv.Title, &conv.CreatedAt, &conv.UpdatedAt)
	return conv, err
}

func (r *PostgresConversationRepository) ownsConversation(ctx context.Context, storeID, userID, id string) (bool, error) {
	var exists bool
	err := r.db.QueryRowContext(ctx, `
		SELECT EXISTS (
			SELECT 1 FROM chat_conversations
			WHERE id::text = $1 AND store_id = $2 AND user_id = $3
		)`, id, storeID, userID).Scan(&exists)
	return exists, err
}

func (r *PostgresConversationRepository) DeleteConversation(ctx context.Context, storeID, userID, id string) error {
	result, err := r.db.ExecContext(ctx, `
		DELETE FROM chat_conversations
		WHERE id::text = $1 AND store_id = $2 AND user_id = $3`, id, storeID, userID)
	if err != nil {
		return err
	}
	affected, _ := result.RowsAffected()
	if affected == 0 {
		return ErrChatConversationNotFound
	}
	return nil
}

func (r *PostgresConversationRepository) ListMessages(ctx context.Context, storeID, userID, conversationID string) ([]model.ChatMessage, error) {
	owned, err := r.ownsConversation(ctx, storeID, userID, conversationID)
	if err != nil {
		return nil, err
	}
	if !owned {
		return nil, ErrChatConversationNotFound
	}
	rows, err := r.db.QueryContext(ctx, `
		SELECT id::text, role, content, feedback, metadata, created_at
		FROM chat_messages
		WHERE conversation_id::text = $1
		ORDER BY created_at ASC, id ASC`, conversationID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]model.ChatMessage, 0)
	for rows.Next() {
		var msg model.ChatMessage
		if err := rows.Scan(&msg.ID, &msg.Role, &msg.Content, &msg.Feedback, &msg.Metadata, &msg.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, msg)
	}
	return out, rows.Err()
}

func (r *PostgresConversationRepository) AddMessage(ctx context.Context, storeID, userID, conversationID, role, content, metadata string) (model.ChatMessage, error) {
	owned, err := r.ownsConversation(ctx, storeID, userID, conversationID)
	if err != nil {
		return model.ChatMessage{}, err
	}
	if !owned {
		return model.ChatMessage{}, ErrChatConversationNotFound
	}
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return model.ChatMessage{}, err
	}
	defer tx.Rollback()

	var msg model.ChatMessage
	err = tx.QueryRowContext(ctx, `
		INSERT INTO chat_messages (conversation_id, role, content, metadata)
		VALUES ($1::uuid, $2, $3, $4)
		RETURNING id::text, role, content, feedback, metadata, created_at`,
		conversationID, role, content, metadata).
		Scan(&msg.ID, &msg.Role, &msg.Content, &msg.Feedback, &msg.Metadata, &msg.CreatedAt)
	if err != nil {
		return model.ChatMessage{}, err
	}
	if _, err := tx.ExecContext(ctx, `
		UPDATE chat_conversations SET updated_at = now()
		WHERE id::text = $1`, conversationID); err != nil {
		return model.ChatMessage{}, err
	}
	if err := tx.Commit(); err != nil {
		return model.ChatMessage{}, err
	}
	return msg, nil
}

func (r *PostgresConversationRepository) SetFeedback(ctx context.Context, storeID, userID, conversationID, content, feedback string) error {
	owned, err := r.ownsConversation(ctx, storeID, userID, conversationID)
	if err != nil {
		return err
	}
	if !owned {
		return ErrChatConversationNotFound
	}
	result, err := r.db.ExecContext(ctx, `
		UPDATE chat_messages SET feedback = $3
		WHERE conversation_id::text = $1 AND id = (
			SELECT id FROM chat_messages
			WHERE conversation_id::text = $1 AND role = 'assistant' AND content = $2
			ORDER BY created_at DESC, id DESC
			LIMIT 1
		)`, conversationID, content, feedback)
	if err != nil {
		return err
	}
	affected, _ := result.RowsAffected()
	if affected == 0 {
		return ErrChatMessageNotFound
	}
	return nil
}

func (r *PostgresConversationRepository) FeedbackExamples(ctx context.Context, storeID string, limit int) ([]model.ChatFeedbackExample, error) {
	if limit <= 0 {
		limit = 20
	}
	rows, err := r.db.QueryContext(ctx, `
		SELECT COALESCE((
				SELECT m2.content FROM chat_messages m2
				WHERE m2.conversation_id = m.conversation_id AND m2.role = 'user'
				  AND (m2.created_at, m2.id) < (m.created_at, m.id)
				ORDER BY m2.created_at DESC, m2.id DESC LIMIT 1
			), ''), m.content, m.feedback
		FROM chat_messages m
		JOIN chat_conversations c ON c.id = m.conversation_id
		WHERE c.store_id = $1 AND m.role = 'assistant' AND m.feedback IN ('like', 'dislike')
		ORDER BY m.created_at DESC, m.id DESC
		LIMIT $2`, storeID, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]model.ChatFeedbackExample, 0)
	for rows.Next() {
		var ex model.ChatFeedbackExample
		if err := rows.Scan(&ex.Question, &ex.Answer, &ex.Feedback); err != nil {
			return nil, err
		}
		out = append(out, ex)
	}
	return out, rows.Err()
}
