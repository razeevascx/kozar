package main

import (
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"sync/atomic"
	"testing"
)

func TestSyncPublishesOnlyServerMetadata(t *testing.T) {
	path := filepath.Join(t.TempDir(), "servers.json")
	err := saveRegistry(path, registry{"app": {Command: []string{"/private/program", "private-args"}}, "loop": {URL: "http://localhost:3001/private", TokenEnv: "SECRET"}, "remote": {URL: "https://example.com/mcp"}})
	if err != nil {
		t.Fatal(err)
	}
	for _, tc := range []struct{ mode, body string }{{"once", `[{"name":"app","transport":"stdio"},{"name":"loop","transport":"http"},{"name":"remote","transport":"remote-http"}]`}, {"clear", "[]"}} {
		ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			raw, _ := io.ReadAll(r.Body)
			if r.Method != "POST" || r.URL.Path != "/api/cli/servers" || r.Header.Get("Authorization") != "Bearer private" || string(raw) != tc.body {
				t.Error("unexpected sync request")
			}
			w.WriteHeader(204)
		}))
		t.Setenv("KOZAR_URL", ts.URL+"/mcp")
		t.Setenv("KOZAR_TOKEN", "private")
		checkCLI(t, "Synced", "--config", path, "sync", tc.mode)
		ts.Close()
	}
}

func TestImportSyncBoundaries(t *testing.T) {
	dest := isolatedClients(t)
	source := filepath.Join(t.TempDir(), "mcp.json")
	if err := os.WriteFile(source, []byte(`{"mcpServers":{"one":{"command":"private","args":["secret"]},"two":{"url":"https://example.org/private"},"three":{"command":"other"}}}`), 0600); err != nil {
		t.Fatal(err)
	}
	var calls atomic.Int32
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		n := calls.Add(1)
		body, _ := io.ReadAll(r.Body)
		if r.URL.Path != "/api/cli/servers" || r.Header.Get("Authorization") != "Bearer private-test-token" {
			t.Error("wrong endpoint or authentication")
		}
		if n == 1 {
			if string(body) != `[{"name":"one","transport":"stdio"},{"name":"two","transport":"remote-http"}]` {
				t.Error("must publish full inventory without credentials")
			}
			w.WriteHeader(204)
			return
		}
		w.WriteHeader(503)
	}))
	defer ts.Close()
	t.Setenv("KOZAR_URL", ts.URL+"/mcp")
	checkCLI(t, "Would import", "import", "--config", source, "--dry-run")
	checkCLI(t, "Imported one", "import", "--config", source, "--local", "--server", "one")
	if calls.Load() != 0 {
		t.Fatal("dry-run or local import contacted gateway")
	}
	checkCLI(t, "Updated Connections", "import", "--config", source, "--server", "two")
	checkCLI(t, "Dashboard sync failed", "import", "--config", source, "--server", "three")
	reg, err := loadRegistry(dest)
	if err != nil || len(reg) != 3 || calls.Load() != 2 {
		t.Fatal("sync failure lost local import or request count changed")
	}
}
