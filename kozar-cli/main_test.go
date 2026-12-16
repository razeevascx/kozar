package main

import (
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

func fixture() *mcp.Server {
	s := mcp.NewServer(&mcp.Implementation{Name: "fixture", Version: "1"}, nil)
	for _, name := range []string{"echo", "call_tool"} {
		s.AddTool(&mcp.Tool{Name: name, InputSchema: object{"type": "object"}}, func(_ context.Context, r *mcp.CallToolRequest) (*mcp.CallToolResult, error) {
			return &mcp.CallToolResult{Content: []mcp.Content{&mcp.TextContent{Text: string(r.Params.Arguments)}}}, nil
		})
	}
	return s
}

func TestMain(m *testing.M) {
	switch os.Getenv("KOZAR_TEST_MODE") {
	case "fixture":
		if os.Getenv("KOZAR_TOKEN") != "" || fixture().Run(context.Background(), &mcp.StdioTransport{}) != nil {
			os.Exit(1)
		}
		os.Exit(0)
	case "bridge":
		main()
		return
	}
	os.Exit(m.Run())
}

func checkCLI(t *testing.T, want string, args ...string) {
	t.Helper()
	var out strings.Builder
	if err := run(t.Context(), args, strings.NewReader(`{"text":"hello"}`), &out); err != nil || !strings.Contains(out.String(), want) {
		t.Fatalf("%v: %v %s", args, err, out.String())
	}
}

func TestSavedStdio(t *testing.T) {
	t.Setenv("KOZAR_TOKEN", "private")
	t.Setenv("KOZAR_TEST_MODE", "fixture")
	p := filepath.Join(t.TempDir(), "servers.json")
	checkCLI(t, "demo", "--config", p, "--env", "KOZAR_TEST_MODE", "add", "demo", "--", os.Args[0])
	if info, err := os.Stat(p); err != nil || info.Mode().Perm() != 0600 {
		t.Fatal("expected private registry", err)
	}
	checkCLI(t, "stdio", "--config", p, "list", "--local")
	checkCLI(t, "echo", "--config", p, "--server", "demo", "schema", "echo")
	checkCLI(t, "hello", "--config", p, "--server", "demo", "call", "echo", "-")
	checkCLI(t, "demo", "--config", p, "remove", "demo")
	if run(t.Context(), []string{"--config", p, "--server", "demo", "tools"}, nil, &strings.Builder{}) == nil {
		t.Fatal("removed server resolved")
	}
}

func TestHTTPAndBridge(t *testing.T) {
	s := fixture()
	h := mcp.NewStreamableHTTPHandler(func(*http.Request) *mcp.Server { return s }, &mcp.StreamableHTTPOptions{Stateless: true, JSONResponse: true})
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		want := ""
		if r.URL.Path == "/gateway" {
			want = "Bearer private"
		}
		if r.Header.Get("Authorization") != want {
			t.Error("incorrect token routing")
		}
		h.ServeHTTP(w, r)
	}))
	defer ts.Close()
	t.Setenv("KOZAR_TOKEN", "private")
	t.Setenv("KOZAR_URL", ts.URL+"/gateway")
	checkCLI(t, "demo_echo", "call", "demo_echo", "-")
	checkCLI(t, "echo", "--url", ts.URL+"/mcp", "tools")
	checkCLI(t, "hello", "--url", ts.URL+"/mcp", "call", "echo", "-")
	t.Setenv("KOZAR_TEST_MODE", "bridge")
	checkCLI(t, "hello", "--env", "KOZAR_TEST_MODE", "call", "echo", "-", "--", os.Args[0], "--url", ts.URL+"/mcp", "serve")
}

func TestRejectUnsafeTargets(t *testing.T) {
	for _, v := range []target{{URL: "http://example.com/mcp"}, {Command: []string{"example"}, Env: []string{"KOZAR_TOKEN"}}, {URL: "https://example.com", TokenEnv: "KOZAR_TOKEN"}} {
		if _, err := transport(t.Context(), v, false); err == nil {
			t.Fatal("accepted unsafe target")
		}
	}
}
