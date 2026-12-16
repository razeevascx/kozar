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

func TestHelpFlagsMatchAcrossCommands(t *testing.T) {
	for _, cmd := range []string{"", "auth", "auth login", "auth logout", "auth status", "mcp", "mcp list", "mcp add", "mcp remove", "mcp rm", "mcp servers", "mcp test", "mcp sync", "mcp sync once", "mcp sync clear", "mcp serve", "serve", "serve web", "serve remote", "skills", "skills install", "skills add", "tools", "tools list", "tools search", "tools call", "tools schema", "version", "list", "add", "remove", "test", "servers", "sync", "search", "schema", "call"} {
		t.Run(cmd, func(t *testing.T) {
			var expected string
			for _, option := range []string{"--help", "-h"} {
				var out strings.Builder
				if err := run(t.Context(), append(strings.Fields(cmd), option), strings.NewReader(""), &out); err != nil {
					t.Fatal(err)
				}
				if out.Len() == 0 || expected != "" && expected != out.String() {
					t.Fatalf("unexpected %s output: %q", option, out.String())
				}
				expected = out.String()
			}
		})
	}
}

func TestCommandSuggestions(t *testing.T) {
	for input, want := range map[string]string{
		"toosl": "kozar tools", "skill": "kozar skills", "auth logni": "kozar auth login", "mcp lsit": "kozar mcp list", "mcp sync ocne": "kozar mcp sync once", "tools serach": "kozar tools search", "serve remtoe": "kozar serve remote", "serve wbe": "kozar serve web", "skills instal": "kozar skills install", "tools list --sever demo": "--server", "login": "kozar auth login", "mcp nonsense": "kozar mcp -h", "tools clal SECRET": "kozar tools call",
	} {
		t.Run(input, func(t *testing.T) {
			var out strings.Builder
			args := append(strings.Fields(input), "--config", filepath.Join(t.TempDir(), "servers.json"))
			err := run(t.Context(), args, strings.NewReader(""), &out)
			if err == nil || !strings.Contains(err.Error(), want) || strings.Contains(err.Error(), "SECRET") || out.Len() != 0 {
				t.Fatalf("%s: %v %s", input, err, out.String())
			}
		})
	}
}
