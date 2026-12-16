package main

import (
	"context"
	"flag"
	"io"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestDashboardListsOnlyServerMetadata(t *testing.T) {
	path := filepath.Join(t.TempDir(), "servers.json")
	if err := saveRegistry(path, registry{"demo": {Command: []string{"private-command"}}}); err != nil {
		t.Fatal(err)
	}
	var failure error
	h := dashboardHandler("127.0.0.1:1234", "/view", path, func(context.Context, time.Duration) ([]remoteServer, error) {
		if failure != nil {
			return nil, failure
		}
		return []remoteServer{{Name: "<script>Example", Slug: "example"}}, nil
	})
	get := func(link string) *httptest.ResponseRecorder {
		w := httptest.NewRecorder()
		h.ServeHTTP(w, httptest.NewRequest("GET", link, nil))
		return w
	}
	const link = "http://127.0.0.1:1234/view"
	page := get(link)
	if page.Header().Get("Cross-Origin-Resource-Policy") != "same-origin" || page.Header().Get("X-Content-Type-Options") != "nosniff" || page.Header().Get("Cache-Control") != "no-store" {
		t.Fatal("missing dashboard privacy headers")
	}
	body := page.Body.String()
	icon := get(link + "/kozar.png")
	if strings.Count(body, "/view/kozar.png") != 2 || icon.Header().Get("Content-Type") != "image/png" || icon.Body.String() != string(dashboardIcon) {
		t.Fatal("expected embedded Kozar header icon and favicon")
	}
	local := strings.Index(body, "<h2>Local servers</h2>")
	if local < 0 || local >= strings.Index(body, "<h2>Remote servers</h2>") {
		t.Fatal("expected local servers before remote servers")
	}
	for _, v := range []string{"demo", "stdio", "&lt;script&gt;Example", "remote:example"} {
		if !strings.Contains(body, v) {
			t.Errorf("missing %s", v)
		}
	}
	if strings.Contains(body, "private-command") || strings.Contains(body, "<script>") {
		t.Fatal("exposed private or unescaped data")
	}
	failure = errSignedOut
	body = get(link).Body.String()
	if !strings.Contains(body, "demo") || !strings.Contains(body, "kozar auth login") {
		t.Fatal("missing signed-out view")
	}
	if get("http://other/view").Code != 404 || get(link+"x").Code != 404 {
		t.Fatal("accepted unexpected host or path")
	}
}

func TestDashboardUsesActiveSite(t *testing.T) {
	t.Setenv("KOZAR_URL", "https://example.org/mcp?private=omitted")
	var opened string
	err := runDashboard(t.Context(), []string{"remote"}, flag.NewFlagSet("", flag.ContinueOnError), nil, "", false, io.Discard, func(link string) error { opened = link; return nil })
	if err != nil || opened != "https://example.org/dashboard/connections" {
		t.Fatal(opened, err)
	}
}
