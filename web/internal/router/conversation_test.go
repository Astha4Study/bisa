package router_test

import (
	"encoding/json"
	"net/http"
	"testing"

	"github.com/gofiber/fiber/v2"

	"bisa/internal/model"
)

func TestChatConversationHistoryPerAccount(t *testing.T) {
	app := newTestApp(t)
	owner := registerOwner(t, app, "chat-owner@example.com")
	other := registerOwner(t, app, "chat-other@example.com")

	resp, _ := doAuthRequest(t, app, http.MethodGet, "/api/v1/chat/conversations", "", "")
	if resp.StatusCode != fiber.StatusUnauthorized {
		t.Fatalf("list without token: want 401, got %d", resp.StatusCode)
	}

	resp, body := doAuthRequest(t, app, http.MethodPost, "/api/v1/chat/conversations", `{"title":"Cek stok gudang"}`, owner.Token)
	if resp.StatusCode != fiber.StatusCreated {
		t.Fatalf("create conversation: want 201, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var conv model.ChatConversation
	if err := json.Unmarshal(body.Data, &conv); err != nil {
		t.Fatalf("decode conversation: %v", err)
	}
	if conv.ID == "" || conv.Title != "Cek stok gudang" {
		t.Fatalf("unexpected conversation: %+v", conv)
	}

	// Akun lain tidak boleh melihat percakapan atau pesan akun pemilik.
	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/chat/conversations", "", other.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("other list: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var otherList []model.ChatConversation
	if err := json.Unmarshal(body.Data, &otherList); err != nil {
		t.Fatalf("decode other list: %v", err)
	}
	if len(otherList) != 0 {
		t.Fatalf("other account should see 0 conversations, got %d", len(otherList))
	}
	resp, _ = doAuthRequest(t, app, http.MethodGet, "/api/v1/chat/conversations/"+conv.ID+"/messages", "", other.Token)
	if resp.StatusCode != fiber.StatusNotFound {
		t.Fatalf("other messages: want 404, got %d", resp.StatusCode)
	}

	resp, body = doAuthRequest(t, app, http.MethodPost, "/api/v1/chat/conversations/"+conv.ID+"/messages",
		`{"role":"user","content":"halo"}`, owner.Token)
	if resp.StatusCode != fiber.StatusCreated {
		t.Fatalf("save user message: want 201, got %d (%+v)", resp.StatusCode, body.Error)
	}
	resp, body = doAuthRequest(t, app, http.MethodPost, "/api/v1/chat/conversations/"+conv.ID+"/messages",
		`{"role":"assistant","content":"balasan","metadata":"{}"}`, owner.Token)
	if resp.StatusCode != fiber.StatusCreated {
		t.Fatalf("save assistant message: want 201, got %d (%+v)", resp.StatusCode, body.Error)
	}

	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/chat/conversations/"+conv.ID+"/messages", "", owner.Token)
	if resp.StatusCode != fiber.StatusOK {
		t.Fatalf("list messages: want 200, got %d (%+v)", resp.StatusCode, body.Error)
	}
	var messages []model.ChatMessage
	if err := json.Unmarshal(body.Data, &messages); err != nil {
		t.Fatalf("decode messages: %v", err)
	}
	if len(messages) != 2 || messages[0].Content != "halo" || messages[1].Content != "balasan" {
		t.Fatalf("unexpected messages: %+v", messages)
	}

	resp, _ = doAuthRequest(t, app, http.MethodPost, "/api/v1/chat/conversations/"+conv.ID+"/feedback",
		`{"content":"balasan","feedback":"like"}`, owner.Token)
	if resp.StatusCode != fiber.StatusNoContent {
		t.Fatalf("feedback: want 204, got %d", resp.StatusCode)
	}
	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/chat/conversations/"+conv.ID+"/messages", "", owner.Token)
	if err := json.Unmarshal(body.Data, &messages); err != nil {
		t.Fatalf("decode messages after feedback: %v", err)
	}
	if messages[1].Feedback != "like" {
		t.Fatalf("want feedback like, got %q", messages[1].Feedback)
	}

	resp, _ = doAuthRequest(t, app, http.MethodDelete, "/api/v1/chat/conversations/"+conv.ID, "", owner.Token)
	if resp.StatusCode != fiber.StatusNoContent {
		t.Fatalf("delete conversation: want 204, got %d", resp.StatusCode)
	}
	resp, body = doAuthRequest(t, app, http.MethodGet, "/api/v1/chat/conversations", "", owner.Token)
	var list []model.ChatConversation
	if err := json.Unmarshal(body.Data, &list); err != nil {
		t.Fatalf("decode list after delete: %v", err)
	}
	if len(list) != 0 {
		t.Fatalf("want 0 conversations after delete, got %d", len(list))
	}
}
