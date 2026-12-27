package subagents

import (
	"context"
	"errors"
	"testing"
	"time"
)

func TestSpawnMaxTwoActive(t *testing.T) {
	m := NewManager(Options{AllowedTools: []string{"kumpulkan_data"}, MaxActive: 2, Timeout: 2 * time.Second})
	block := make(chan struct{})
	runner := func(ctx context.Context, goal string) (string, error) {
		select {
		case <-block:
			return "ok", nil
		case <-ctx.Done():
			return "", ctx.Err()
		}
	}
	id1, err := m.Spawn("task-1", "store-1", "A", "g", []string{"kumpulkan_data"}, runner)
	if err != nil {
		t.Fatal(err)
	}
	id2, err := m.Spawn("task-1", "store-1", "B", "g", []string{"kumpulkan_data"}, runner)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := m.Spawn("task-1", "store-1", "C", "g", []string{"kumpulkan_data"}, runner); err == nil {
		t.Fatal("sub-agent ke-3 harus ditolak (max 2 aktif)")
	}
	close(block)
	_ = m.Wait(context.Background(), []string{id1, id2}, time.Second)
}

func TestSpawnForbidsSpawnAndExecuteAction(t *testing.T) {
	m := NewManager(Options{AllowedTools: []string{"spawn_subagent", "execute_action", "kumpulkan_data"}})
	if _, err := m.Spawn("t", "s", "A", "g", []string{"spawn_subagent"}, nil); err == nil {
		t.Fatal("spawn_subagent harus ditolak")
	}
	if _, err := m.Spawn("t", "s", "A", "g", []string{"execute_action"}, nil); err == nil {
		t.Fatal("execute_action harus ditolak")
	}
	if _, err := m.Spawn("t", "s", "A", "g", []string{"baca_db"}, nil); err == nil {
		t.Fatal("tool di luar izin user harus ditolak")
	}
}

func TestIsolationAndResult(t *testing.T) {
	m := NewManager(Options{AllowedTools: []string{"kumpulkan_data"}, Timeout: time.Second})
	id, err := m.Spawn("task-x", "store-x", "A", "g", []string{"kumpulkan_data"}, func(ctx context.Context, goal string) (string, error) {
		return "hasil", nil
	})
	if err != nil {
		t.Fatal(err)
	}
	_ = m.Wait(context.Background(), []string{id}, time.Second)
	ag, ok := m.Status(id)
	if !ok || ag.TaskID != "task-x" || ag.StoreID != "store-x" {
		t.Fatalf("isolasi agent salah: %+v", ag)
	}
	res, err := m.Result(id)
	if err != nil || res != "hasil" {
		t.Fatalf("hasil salah: %q %v", res, err)
	}
}

func TestTimeoutMarksFailed(t *testing.T) {
	m := NewManager(Options{AllowedTools: []string{"kumpulkan_data"}, Timeout: 30 * time.Millisecond})
	id, _ := m.Spawn("task-1", "store-1", "A", "g", []string{"kumpulkan_data"}, func(ctx context.Context, goal string) (string, error) {
		<-ctx.Done()
		return "", ctx.Err()
	})
	_ = m.Wait(context.Background(), []string{id}, time.Second)
	ag, _ := m.Status(id)
	if ag.Status != StatusFailed || ag.Err != "timeout" {
		t.Fatalf("harus gagal timeout: %+v", ag)
	}
}

func TestStopAllStopsRunning(t *testing.T) {
	m := NewManager(Options{AllowedTools: []string{"kumpulkan_data"}, Timeout: time.Second})
	id, _ := m.Spawn("task-1", "store-1", "A", "g", []string{"kumpulkan_data"}, func(ctx context.Context, goal string) (string, error) {
		<-ctx.Done()
		return "", ctx.Err()
	})
	m.StopAll("task-1", "user menekan Stop")
	_ = m.Wait(context.Background(), []string{id}, time.Second)
	ag, _ := m.Status(id)
	if ag.Status != StatusStopped {
		t.Fatalf("status harus dihentikan: %+v", ag)
	}
}

func TestRetryFailedMaxTwice(t *testing.T) {
	m := NewManager(Options{AllowedTools: []string{"kumpulkan_data"}, Timeout: time.Second})
	id, _ := m.Spawn("task-1", "store-1", "A", "g", []string{"kumpulkan_data"}, func(ctx context.Context, goal string) (string, error) {
		return "", errors.New("gagal")
	})
	_ = m.Wait(context.Background(), []string{id}, time.Second)
	if err := m.Retry(id); err != nil {
		t.Fatal(err)
	}
	_ = m.Wait(context.Background(), []string{id}, time.Second)
	if err := m.Retry(id); err == nil {
		t.Fatal("percobaan kedua harus ditolak (maks 2)")
	}
}

func TestSendOnlyWhileRunning(t *testing.T) {
	m := NewManager(Options{AllowedTools: []string{"kumpulkan_data"}, Timeout: time.Second})
	block := make(chan struct{})
	id, _ := m.Spawn("task-1", "store-1", "A", "g", []string{"kumpulkan_data"}, func(ctx context.Context, goal string) (string, error) {
		<-block
		return "ok", nil
	})
	if err := m.Send(id, "instruksi tambahan"); err != nil {
		t.Fatal(err)
	}
	close(block)
	_ = m.Wait(context.Background(), []string{id}, time.Second)
	if err := m.Send(id, "lagi"); err == nil {
		t.Fatal("send setelah selesai harus ditolak")
	}
}
