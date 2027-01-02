package model

import "time"

// ChatConversation is one chat thread owned by an account (user) within a store.
type ChatConversation struct {
	ID        string    `json:"id"`
	Title     string    `json:"title"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// ChatFeedbackExample is one rated assistant answer with the user question it answered.
type ChatFeedbackExample struct {
	Question string `json:"question"`
	Answer   string `json:"answer"`
	Feedback string `json:"feedback"`
}

// ChatMessage is one persisted user or assistant turn inside a conversation.
type ChatMessage struct {
	ID        string    `json:"id"`
	Role      string    `json:"role"`
	Content   string    `json:"content"`
	Feedback  string    `json:"feedback"`
	Metadata  string    `json:"metadata"`
	CreatedAt time.Time `json:"created_at"`
}
