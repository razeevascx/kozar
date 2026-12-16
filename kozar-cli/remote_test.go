package main

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

func setupRemote(t *testing.T) string {
	t.Helper()
	gateway := fixture()
	for _, op := range []string{"search_tools", "get_tool_schema"} {
		gateway.AddTool(&mcp.Tool{Name: op, InputSchema: object{"type": "object"}}, func(_ context.Context, r *mcp.CallToolRequest) (*mcp.CallToolResult, error) {
			var a struct {
				Server, Query, Name string
				Offset              int
			}
			if err := json.Unmarshal(r.Params.Arguments, &a); err != nil {
				t.Error(err)
			}
			var text string
			switch {
			case op == "get_tool_schema":
				text = `{"name":"demo_echo","inputSchema":{"type":"object"}}`
			case a.Server == "demo":
				text = `{"tools":[{"name":"demo_echo","server":"demo","description":"Echo text"}]}`
			case a.Server == "down":
				text = `{"tools":[],"failedConnections":["Offline"]}`
			case a.Offset == 0:
				text = `{"servers":[{"slug":"down","name":"Offline"}],"nextOffset":1}`
			default:
				text = `{"servers":[{"slug":"demo","name":"Remote Demo"}]}`
			}
			return &mcp.CallToolResult{Content: []mcp.Content{&mcp.TextContent{Text: text}}}, nil
		})
	}
	local := fixture()
	handler := mcp.NewStreamableHTTPHandler(func(r *http.Request) *mcp.Server {
		if r.URL.Path == "/gateway" {
			if r.Header.Get("Authorization") != "Bearer private" {
				t.Error("missing gateway token")
			}
			return gateway
		}
		if r.Header.Get("Authorization") != "" {
			t.Error("gateway token sent to local target")
		}
		return local
	}, &mcp.StreamableHTTPOptions{Stateless: true, JSONResponse: true})
	ts := httptest.NewServer(handler)
	t.Cleanup(ts.Close)
	t.Setenv("KOZAR_TOKEN", "private")
	t.Setenv("KOZAR_URL", ts.URL+"/gateway")
	p := filepath.Join(t.TempDir(), "servers.json")
	if err := saveRegistry(p, registry{"demo": {URL: ts.URL + "/local"}}); err != nil {
		t.Fatal(err)
	}
	return p
}

func TestRemoteAndSavedServers(t *testing.T) {
	path := setupRemote(t)
	var listing strings.Builder
	if err := run(t.Context(), []string{"mcp", "--config", path}, nil, &listing); err != nil {
		t.Fatal(err)
	}
	text := listing.String()
	if strings.Join(strings.Fields(text), " ") != "Local MCP NAME TRANSPORT demo http Remote MCP NAME TRANSPORT Offline gateway Remote Demo gateway" {
		t.Fatalf("unexpected listing: %s", text)
	}
	checkCLI(t, "demo_echo", "tools", "list", "--server", "remote:Remote Demo")
	checkCLI(t, "Remote Demo", "mcp", "list", "--config", path, "--json")
	checkCLI(t, "http", "mcp", "list", "--config", path)
	checkCLI(t, "Connected to remote:demo", "mcp", "test", "remote:demo")
	checkCLI(t, "demo_echo", "tools", "list", "--server", "remote:demo")
	checkCLI(t, "Echo text", "tools", "search", "echo", "--server", "remote:demo")
	checkCLI(t, "inputSchema", "tools", "schema", "demo_echo", "--server", "remote:demo")
	checkCLI(t, "demo_echo", "tools", "call", "demo_echo", "--server", "remote:demo")
	for _, args := range [][]string{{"mcp", "test", "remote:down"}, {"mcp", "test", "remote:unknown"}, {"tools", "call", "other_echo", "--server", "remote:demo"}, {"tools", "list", "--server", "remote:demo", "--url", "http://127.0.0.1:1"}} {
		if err := run(t.Context(), args, nil, io.Discard); err == nil {
			t.Fatalf("accepted %v", args)
		}
	}
	t.Setenv("KOZAR_TOKEN", "")
	t.Setenv("KOZAR_URL", "://")
	var out strings.Builder
	if err := run(t.Context(), []string{"mcp", "list", "--config", path}, nil, &out); err == nil || !strings.Contains(out.String(), "demo") {
		t.Fatal("expected saved servers and a remote error")
	}
	checkCLI(t, "demo", "mcp", "list", "--local", "--config", path)
}

func TestRemoteAndCombinedStdio(t *testing.T) {
	path := setupRemote(t)
	t.Setenv("KOZAR_TEST_MODE", "bridge")
	for _, tc := range []struct {
		target, tool string
		args         []string
	}{
		{"scoped", "demo_echo", []string{"remote:demo"}},
		{"combined", "local.demo.echo", []string{"--include", "demo", "--config", path}},
		{"offline", "local.demo.echo", []string{"--include", "demo", "--config", path}},
	} {
		t.Run(tc.target, func(t *testing.T) {
			if tc.target == "offline" {
				t.Setenv("KOZAR_TOKEN", "")
				t.Setenv("KOZAR_URL", "://")
			}
			ctx, cancel := context.WithTimeout(t.Context(), 10*time.Second)
			defer cancel()
			cmd := exec.CommandContext(ctx, os.Args[0], append([]string{"mcp", "serve"}, tc.args...)...)
			s, err := openSession(ctx, &mcp.CommandTransport{Command: cmd}, true, 5*time.Second)
			if err != nil {
				t.Fatal(err)
			}
			defer s.Close()
			var out strings.Builder
			if err := execute(ctx, s, false, "tools", nil, nil, &out, time.Second, 0); err != nil {
				t.Fatal(err)
			}
			if strings.Contains(out.String(), "search_tools") != (tc.target == "combined") {
				t.Fatal("incorrect gateway visibility", out.String())
			}
			out.Reset()
			if err := invoke(ctx, s, tc.tool, object{"text": "hello"}, &out, false); err != nil || !strings.Contains(out.String(), "hello") {
				t.Fatalf("bridge failed: %v %s", err, out.String())
			}
		})
	}
}

func TestRemoteShortNames(t *testing.T) {
	servers := []remoteServer{{Name: "Supabase", Slug: "supabase_3303f5dc1547"}}
	if match, err := resolveRemote(servers, "supabase"); err != nil || match != servers[0] {
		t.Fatal(match, err)
	}
	servers = append(servers, remoteServer{Name: "Supabase", Slug: "supabase_111111111111"})
	if _, err := resolveRemote(servers, "supabase"); err == nil {
		t.Fatal("accepted ambiguous name")
	}
	if match, err := resolveRemote(servers, servers[1].Slug); err != nil || match != servers[1] {
		t.Fatal(match, err)
	}
}
