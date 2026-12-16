package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

func schemaSession(t testing.TB, handle func(context.Context, string) string) *mcp.ClientSession {
	t.Helper()
	server := newBridge()
	server.AddTool(&mcp.Tool{Name: "get_tool_schema", InputSchema: object{"type": "object"}}, func(ctx context.Context, r *mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		var args struct{ Name string }
		if err := json.Unmarshal(r.Params.Arguments, &args); err != nil {
			return nil, err
		}
		text := fmt.Sprintf(`{"name":%q,"inputSchema":{"type":"object"}}`, handle(ctx, args.Name))
		return &mcp.CallToolResult{Content: []mcp.Content{&mcp.TextContent{Text: text}}}, nil
	})
	ts := httptest.NewServer(mcp.NewStreamableHTTPHandler(func(*http.Request) *mcp.Server { return server }, &mcp.StreamableHTTPOptions{Stateless: true, JSONResponse: true}))
	t.Cleanup(ts.Close)
	session, err := connect(t.Context(), target{URL: ts.URL}, false, 5*time.Second)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { session.Close() })
	return session
}

func sampleTools(n int) []*mcp.Tool {
	tools := make([]*mcp.Tool, n)
	for i := range tools {
		tools[i] = &mcp.Tool{Name: fmt.Sprintf("demo_%d", i)}
	}
	return tools
}

func BenchmarkLoadSchemas(b *testing.B) {
	session := schemaSession(b, func(_ context.Context, name string) string { time.Sleep(10 * time.Millisecond); return name })
	tools := sampleTools(24)
	for b.Loop() {
		if err := loadSchemas(b.Context(), session, tools); err != nil {
			b.Fatal(err)
		}
	}
}

func BenchmarkResolveRemote(b *testing.B) {
	servers := make([]remoteServer, 500)
	for i := range servers {
		servers[i] = remoteServer{Slug: fmt.Sprintf("demo%d_abcdef123456", i)}
	}
	for b.Loop() {
		if _, err := resolveRemote(servers, "demo499"); err != nil {
			b.Fatal(err)
		}
	}
}

func BenchmarkSuggest(b *testing.B) {
	for b.Loop() {
		closest("completino", commandChoices[""])
	}
}

func TestSchemaRequestsBoundedAndOrdered(t *testing.T) {
	var active, peak atomic.Int32
	session := schemaSession(t, func(ctx context.Context, name string) string {
		n := active.Add(1)
		defer active.Add(-1)
		for prev := peak.Load(); prev < n; prev = peak.Load() {
			if peak.CompareAndSwap(prev, n) {
				break
			}
		}
		select {
		case <-time.After(15 * time.Millisecond):
		case <-ctx.Done():
		}
		return name
	})
	tools := sampleTools(18)
	if err := loadSchemas(t.Context(), session, tools); err != nil {
		t.Fatal(err)
	}
	if peak.Load() < 2 || peak.Load() > bridgeConcurrency {
		t.Fatalf("peak concurrency %d", peak.Load())
	}
	for i, tool := range tools {
		if tool.Name != fmt.Sprintf("demo_%d", i) || tool.InputSchema == nil {
			t.Fatalf("wrong schema at %d", i)
		}
	}
}

func TestSchemaMismatchStopsDiscovery(t *testing.T) {
	var calls atomic.Int32
	session := schemaSession(t, func(ctx context.Context, name string) string {
		calls.Add(1)
		if name == "demo_0" {
			return "other"
		}
		select {
		case <-ctx.Done():
		case <-time.After(250 * time.Millisecond):
		}
		return name
	})
	err := loadSchemas(t.Context(), session, sampleTools(30))
	if err == nil || !strings.Contains(err.Error(), "mismatched") {
		t.Fatalf("expected schema mismatch, got %v", err)
	}
	if calls.Load() >= 30 {
		t.Fatal("continued after failure")
	}
}

func BenchmarkServerSummary(b *testing.B) {
	reg := registry{}
	for i := range 500 {
		reg[fmt.Sprintf("app-%03d", i)] = target{URL: "https://example.org/mcp"}
	}
	for b.Loop() {
		reg.summary()
	}
}

func BenchmarkStdinArguments(b *testing.B) {
	raw := `{"input":"` + strings.Repeat("x", 256<<10) + `"}`
	for b.Loop() {
		if _, err := arguments("-", strings.NewReader(raw)); err != nil {
			b.Fatal(err)
		}
	}
}
