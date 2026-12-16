package main

import (
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"time"
)

func TestBrowserLoginOutput(t *testing.T) {
	for _, tc := range []struct {
		name                     string
		manual, failed, declined bool
	}{
		{name: "automatic"}, {name: "manual", manual: true}, {name: "launcher failed", failed: true}, {name: "declined", declined: true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				if r.URL.Path == "/mcp/cli/start" {
					io.WriteString(w, `{"secret":"device-secret","ticket":"browser-ticket","code":"ABC-123"}`)
					return
				}
				if tc.declined {
					w.WriteHeader(http.StatusForbidden)
					return
				}
				io.WriteString(w, `{"token":"private-token"}`)
			}))
			defer server.Close()
			u, _ := url.Parse(server.URL)
			launch := func(link string) error {
				if link != server.URL+"/cli/login?ticket=browser-ticket" {
					t.Error("incorrect browser link")
				}
				if tc.failed {
					return errors.New("no browser")
				}
				return nil
			}
			if tc.manual {
				launch = nil
			}
			var progress strings.Builder
			token, err := browserLogin(t.Context(), u, launch, &progress, 20*time.Millisecond)
			if tc.declined {
				if err == nil || !strings.Contains(err.Error(), "No new login was saved") || token != "" {
					t.Fatal("missing decline explanation")
				}
			} else if err != nil || token != "private-token" {
				t.Fatal("login failed")
			}
			text := progress.String()
			if !strings.Contains(text, "ABC-123") || strings.Contains(text, "device-secret") || strings.Contains(text, "private-token") {
				t.Fatal("incorrect login output")
			}
			if strings.Contains(text, "browser-ticket") != (tc.manual || tc.failed) {
				t.Fatal("unexpected link visibility")
			}
		})
	}
}

func TestManualLoginFlagIsScopedToLogin(t *testing.T) {
	checkCLI(t, "--no-browser", "auth", "--help")
	if err := run(t.Context(), []string{"--no-browser", "auth", "status"}, nil, io.Discard); err == nil || !strings.Contains(err.Error(), "only with kozar auth login") {
		t.Fatal("expected login-only flag error")
	}
}
