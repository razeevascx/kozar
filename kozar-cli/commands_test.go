package main

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"
	"github.com/zalando/go-keyring"
)

func TestGroupedCommands(t *testing.T) {
	keyring.MockInit()
	t.Setenv("KOZAR_TOKEN", "")
	path := filepath.Join(t.TempDir(), "servers.json")
	checkCLI(t, "login", "auth", "--help")
	checkCLI(t, "add NAME", "help", "mcp")
	checkCLI(t, "schema NAME", "tools", "--help")
	checkCLI(t, "No saved MCP servers", "mcp", "list", "--config", path)
	checkCLI(t, "[]", "--json", "mcp", "list", "--config", path)
	t.Setenv("KOZAR_TEST_MODE", "fixture")
	checkCLI(t, "Added demo", "mcp", "add", "demo", "--env", "KOZAR_TEST_MODE", "--config", path, "--", os.Args[0])
	checkCLI(t, "Connected to fixture", "mcp", "test", "demo", "--config", path)
	checkCLI(t, "TOOL", "tools", "list", "--config", path, "--server", "demo")
	checkCLI(t, "No tools found", "tools", "search", "nothing", "--server", "demo", "--config", path)
	checkCLI(t, "hello", "tools", "call", "echo", "-", "--server", "demo", "--config", path)
	checkCLI(t, "inputSchema", "tools", "schema", "echo", "--json", "--server", "demo", "--config", path)
	checkCLI(t, "Removed demo", "mcp", "remove", "demo", "--config", path)
}

func TestGatewayLoginLifecycle(t *testing.T) {
	keyring.MockInit()
	t.Setenv("KOZAR_TOKEN", "")
	s := fixture()
	h := mcp.NewStreamableHTTPHandler(func(*http.Request) *mcp.Server { return s }, &mcp.StreamableHTTPOptions{Stateless: true, JSONResponse: true})
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "Bearer valid-private-token" {
			w.WriteHeader(401)
			return
		}
		h.ServeHTTP(w, r)
	}))
	defer ts.Close()
	t.Setenv("KOZAR_URL", ts.URL+"/mcp")
	checkCLI(t, "Not signed in", "auth", "status")
	login := func(token string) error {
		var out strings.Builder
		err := authenticate(t.Context(), []string{"login"}, humanWriter{&out}, time.Second*5, func(context.Context, *url.URL) (string, error) { return token, nil })
		if strings.Contains(out.String(), token) || err != nil && strings.Contains(err.Error(), token) {
			t.Fatal("token exposed")
		}
		return err
	}
	if err := login("valid-private-token"); err != nil {
		t.Fatal(err)
	}
	if login("invalid-token") == nil {
		t.Fatal("accepted rejected token")
	}
	checkCLI(t, "Signed in", "auth", "status")
	checkCLI(t, "Connected to fixture", "mcp", "test")
	t.Setenv("KOZAR_URL", ts.URL+"/another")
	if _, err := gatewayToken(gatewayURL()); !errors.Is(err, errSignedOut) {
		t.Fatal("saved token crossed gateway boundary")
	}
	t.Setenv("KOZAR_URL", ts.URL+"/mcp")
	checkCLI(t, "Signed out", "auth", "logout")
	checkCLI(t, "Not signed in", "auth", "status")
	t.Setenv("KOZAR_TOKEN", "valid-private-token")
	checkCLI(t, "KOZAR_TOKEN", "auth", "status")
	checkCLI(t, "still set", "auth", "logout")
}
