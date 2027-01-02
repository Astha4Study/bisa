package handler

import (
	"context"
	"strings"
	"testing"

	"bisa/internal/repository"
)

func TestPromptFeedbackMenyisipkanContohSukaDanTidakSuka(t *testing.T) {
	ctx := context.Background()
	repo := repository.NewInMemoryConversationRepository()
	conv, err := repo.CreateConversation(ctx, "store-1", "user-1", "uji")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := repo.AddMessage(ctx, "store-1", "user-1", conv.ID, "user", "berapa omzet?", ""); err != nil {
		t.Fatal(err)
	}
	if _, err := repo.AddMessage(ctx, "store-1", "user-1", conv.ID, "assistant", "Omzet Rp10.000", ""); err != nil {
		t.Fatal(err)
	}
	if _, err := repo.AddMessage(ctx, "store-1", "user-1", conv.ID, "user", "sebutkan stok", ""); err != nil {
		t.Fatal(err)
	}
	if _, err := repo.AddMessage(ctx, "store-1", "user-1", conv.ID, "assistant", "Stok kosong semua", ""); err != nil {
		t.Fatal(err)
	}
	if err := repo.SetFeedback(ctx, "store-1", "user-1", conv.ID, "Omzet Rp10.000", "like"); err != nil {
		t.Fatal(err)
	}
	if err := repo.SetFeedback(ctx, "store-1", "user-1", conv.ID, "Stok kosong semua", "dislike"); err != nil {
		t.Fatal(err)
	}

	h := NewChatHandler("", "", "", nil)
	h.SetFeedbackExamples(repo)
	prompt := h.promptFeedback(ctx, "store-1")

	if !strings.Contains(prompt, "DISUKAI") || !strings.Contains(prompt, "berapa omzet?") {
		t.Fatalf("contoh suka tidak masuk prompt: %q", prompt)
	}
	if !strings.Contains(prompt, "TIDAK DISUKAI") || !strings.Contains(prompt, "Stok kosong semua") {
		t.Fatalf("contoh tidak suka tidak masuk prompt: %q", prompt)
	}
	if got := h.promptFeedback(ctx, "store-lain"); got != "" {
		t.Fatalf("store lain harus kosong, dapat %q", got)
	}
}
