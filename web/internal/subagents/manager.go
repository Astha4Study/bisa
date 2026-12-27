package subagents

import (
	"context"
	"fmt"
	"sync"
	"time"
)

type Status string

const (
	StatusRunning Status = "berjalan"
	StatusDone    Status = "selesai"
	StatusFailed  Status = "gagal"
	StatusStopped Status = "dihentikan"
)

type Agent struct {
	ID        string
	TaskID    string
	StoreID   string
	Name      string
	Goal      string
	Tools     []string
	Status    Status
	Result    string
	Err       string
	Reason    string
	Inbox     []string
	Attempts  int
	Cancel    context.CancelFunc
	startedAt time.Time
	finishAt  time.Time
	runner    Runner
}

type Runner func(ctx context.Context, goal string) (string, error)

type Manager struct {
	mu           sync.Mutex
	baseCtx      context.Context
	baseCancel   context.CancelFunc
	agents       map[string]*Agent
	allowedTools map[string]bool
	maxActive    int
	maxPerTask   int
	timeout      time.Duration
}

type Options struct {
	AllowedTools []string
	MaxActive    int
	MaxPerTask   int
	Timeout      time.Duration
}

func NewManager(opts Options) *Manager {
	ctx, cancel := context.WithCancel(context.Background())
	if opts.MaxActive <= 0 {
		opts.MaxActive = 2
	}
	if opts.MaxPerTask <= 0 {
		opts.MaxPerTask = 6
	}
	if opts.Timeout <= 0 {
		opts.Timeout = 60 * time.Second
	}
	allowed := map[string]bool{}
	for _, t := range opts.AllowedTools {
		allowed[t] = true
	}
	return &Manager{
		baseCtx:      ctx,
		baseCancel:   cancel,
		agents:       map[string]*Agent{},
		allowedTools: allowed,
		maxActive:    opts.MaxActive,
		maxPerTask:   opts.MaxPerTask,
		timeout:      opts.Timeout,
	}
}

// Spawn membuat sub-agent baru. Aturan backend dipaksakan di sini.
func (m *Manager) Spawn(taskID, storeID, name, goal string, tools []string, runner Runner) (string, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	if taskID == "" || storeID == "" {
		return "", fmt.Errorf("task_id dan store_id wajib diisi")
	}
	for _, t := range tools {
		if t == "spawn_subagent" {
			return "", fmt.Errorf("sub-agent tidak boleh memiliki tool spawn_subagent")
		}
		if t == "execute_action" {
			return "", fmt.Errorf("sub-agent tidak boleh memiliki tool execute_action")
		}
		if !m.allowedTools[t] {
			return "", fmt.Errorf("tool %s tidak diizinkan untuk user ini", t)
		}
	}
	active := 0
	totalTask := 0
	for _, a := range m.agents {
		if a.Status == StatusRunning {
			active++
		}
		if a.TaskID == taskID {
			totalTask++
		}
	}
	if active >= m.maxActive {
		return "", fmt.Errorf("maksimal %d sub-agent aktif", m.maxActive)
	}
	if totalTask >= m.maxPerTask {
		return "", fmt.Errorf("maksimal %d sub-agent per tugas", m.maxPerTask)
	}
	id := fmt.Sprintf("agent-%d", len(m.agents)+1)
	agent := &Agent{
		ID:      id,
		TaskID:  taskID,
		StoreID: storeID,
		Name:    name,
		Goal:    goal,
		Tools:   append([]string{}, tools...),
		Status:  StatusRunning,
		runner:  runner,
	}
	m.agents[id] = agent
	go m.run(agent)
	return id, nil
}

func (m *Manager) run(agent *Agent) {
	m.mu.Lock()
	ctx, cancel := context.WithTimeout(m.baseCtx, m.timeout)
	agent.Cancel = cancel
	agent.startedAt = time.Now()
	agent.Attempts++
	m.mu.Unlock()
	defer cancel()

	result, err := agent.runner(ctx, agent.Goal)
	m.mu.Lock()
	defer m.mu.Unlock()
	if agent.Status == StatusStopped {
		agent.finishAt = time.Now()
		return
	}
	if err != nil {
		if ctx.Err() == context.DeadlineExceeded {
			agent.Status = StatusFailed
			agent.Err = "timeout"
		} else {
			agent.Status = StatusFailed
			agent.Err = err.Error()
		}
	} else {
		agent.Status = StatusDone
		agent.Result = result
	}
	agent.finishAt = time.Now()
}

func (m *Manager) Stop(id, reason string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	a, ok := m.agents[id]
	if !ok {
		return fmt.Errorf("agent tidak ditemukan")
	}
	if a.Status == StatusRunning {
		a.Status = StatusStopped
		a.Reason = reason
		a.finishAt = time.Now()
	}
	if a.Cancel != nil {
		a.Cancel()
	}
	return nil
}

func (m *Manager) StopAll(taskID, reason string) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, a := range m.agents {
		if a.TaskID == taskID && a.Status == StatusRunning {
			a.Status = StatusStopped
			a.Reason = reason
			a.finishAt = time.Now()
			if a.Cancel != nil {
				a.Cancel()
			}
		}
	}
}

func (m *Manager) CancelAll() {
	m.baseCancel()
}

func (m *Manager) List(taskID string) []Agent {
	m.mu.Lock()
	defer m.mu.Unlock()
	out := []Agent{}
	for _, a := range m.agents {
		if a.TaskID == taskID {
			out = append(out, snapshot(a))
		}
	}
	return out
}

func (m *Manager) Status(id string) (Agent, bool) {
	m.mu.Lock()
	defer m.mu.Unlock()
	a, ok := m.agents[id]
	if !ok {
		return Agent{}, false
	}
	return snapshot(a), true
}

func (m *Manager) Wait(ctx context.Context, ids []string, timeout time.Duration) error {
	if timeout <= 0 {
		timeout = 30 * time.Second
	}
	deadline := time.After(timeout)
	for {
		done := true
		m.mu.Lock()
		for _, id := range ids {
			a, ok := m.agents[id]
			if ok && a.Status == StatusRunning {
				done = false
				break
			}
		}
		m.mu.Unlock()
		if done {
			return nil
		}
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-deadline:
			return fmt.Errorf("waktu tunggu habis")
		case <-time.After(10 * time.Millisecond):
		}
	}
}

func (m *Manager) Result(id string) (string, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	a, ok := m.agents[id]
	if !ok {
		return "", fmt.Errorf("agent tidak ditemukan")
	}
	switch a.Status {
	case StatusDone:
		return a.Result, nil
	case StatusFailed:
		return a.Err, fmt.Errorf("agent gagal")
	case StatusStopped:
		return "", fmt.Errorf("agent dihentikan: %s", a.Reason)
	default:
		return "", fmt.Errorf("agent masih berjalan")
	}
}

func (m *Manager) Send(id, msg string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	a, ok := m.agents[id]
	if !ok {
		return fmt.Errorf("agent tidak ditemukan")
	}
	if a.Status != StatusRunning {
		return fmt.Errorf("agent sudah tidak berjalan")
	}
	a.Inbox = append(a.Inbox, msg)
	return nil
}

func (m *Manager) Retry(id string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	a, ok := m.agents[id]
	if !ok {
		return fmt.Errorf("agent tidak ditemukan")
	}
	if a.Status != StatusFailed {
		return fmt.Errorf("hanya agent gagal yang bisa diulang")
	}
	if a.Attempts >= 2 {
		return fmt.Errorf("batas percobaan habis")
	}
	a.Status = StatusRunning
	a.Err = ""
	go m.run(a)
	return nil
}

func snapshot(a *Agent) Agent {
	return Agent{
		ID:       a.ID,
		TaskID:   a.TaskID,
		StoreID:  a.StoreID,
		Name:     a.Name,
		Goal:     a.Goal,
		Tools:    append([]string{}, a.Tools...),
		Status:   a.Status,
		Result:   a.Result,
		Err:      a.Err,
		Reason:   a.Reason,
		Inbox:    append([]string{}, a.Inbox...),
		Attempts: a.Attempts,
	}
}
