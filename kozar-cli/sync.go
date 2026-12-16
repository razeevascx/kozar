package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"time"
)

func gatewayURL() string {
	if endpoint := os.Getenv("KOZAR_URL"); endpoint != "" {
		return endpoint
	}
	return publicGateway
}

type localEntry struct {
	Name      string `json:"name"`
	Transport string `json:"transport"`
}

func localEntries(path string) ([]localEntry, error) {
	reg, err := loadRegistry(path)
	if err != nil {
		return nil, err
	}
	entries := []localEntry{}
	for _, item := range reg.summary() {
		name := item["name"]
		t := reg[name]
		if !namePattern.MatchString(name) || validateTarget(t) != nil {
			continue
		}
		if t.URL != "" {
			u, _ := url.Parse(t.URL)
			if !isLoopback(u) {
				continue
			}
		}
		entries = append(entries, localEntry{name, item["transport"]})
	}
	return entries, nil
}

func syncDashboard(ctx context.Context, path string, args []string, out io.Writer) error {
	if len(args) > 1 || len(args) == 1 && args[0] != "once" && args[0] != "clear" {
		return errors.New("usage: kozar sync [once|clear]")
	}
	gateway := gatewayURL()
	if err := validateTarget(target{URL: gateway}); err != nil {
		return err
	}
	token := os.Getenv("KOZAR_TOKEN")
	if token == "" {
		return errors.New("set KOZAR_TOKEN before syncing")
	}
	u, _ := url.Parse(gateway)
	endpoint := u.ResolveReference(&url.URL{Path: "/mcp/local"}).String()
	client := &http.Client{Transport: bearer{token, endpoint}, Timeout: 15 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()
	previous := -1
	for {
		entries := []localEntry{}
		if len(args) == 0 || args[0] != "clear" {
			var err error
			entries, err = localEntries(path)
			if err != nil {
				return err
			}
		}
		body, err := json.Marshal(entries)
		if err != nil {
			return err
		}
		req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(body))
		if err != nil {
			return err
		}
		req.Header.Set("Content-Type", "application/json")
		res, err := client.Do(req)
		if ctx.Err() != nil {
			if res != nil {
				res.Body.Close()
			}
			return nil
		}
		if err != nil {
			return errors.New("dashboard sync failed, check KOZAR_URL and connectivity")
		}
		res.Body.Close()
		if res.StatusCode != http.StatusNoContent {
			return fmt.Errorf("dashboard sync failed (HTTP %d)", res.StatusCode)
		}
		if previous != len(entries) {
			fmt.Fprintf(out, "Synced %d local servers to Kozar.\n", len(entries))
			previous = len(entries)
		}
		if len(args) > 0 {
			return nil
		}
		select {
		case <-ctx.Done():
			return nil
		case <-ticker.C:
		}
	}
}
