package main

import (
	"io"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"
)

func TestSyncPublishesOnlyLocalMetadata(t *testing.T) {
	path := filepath.Join(t.TempDir(), "servers.json")
	err := saveRegistry(path, registry{"app": {Command: []string{"/private/program", "private-args"}}, "loop": {URL: "http://localhost:3001/private", TokenEnv: "SECRET"}, "remote": {URL: "https://example.com/mcp"}})
	if err != nil {
		t.Fatal(err)
	}
	for _, tc := range []struct{ mode, body string }{{"once", `[{"name":"app","transport":"stdio"},{"name":"loop","transport":"http"}]`}, {"clear", "[]"}} {
		ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			raw, _ := io.ReadAll(r.Body)
			if r.Method != "POST" || r.URL.Path != "/mcp/local" || r.Header.Get("Authorization") != "Bearer private" || string(raw) != tc.body {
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
