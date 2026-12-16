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

func inventoryEntries(reg registry) []serverSummary {
	summary := reg.summary()
	entries := summary[:0]
	for _, item := range summary {
		name := item.Name
		t := reg[name]
		if !namePattern.MatchString(name) || validateTarget(t) != nil {
			continue
		}
		if t.URL != "" {
			u, _ := url.Parse(t.URL)
			if !isLoopback(u) {
				item.Transport = "remote-http"
			}
		}
		entries = append(entries, item)
	}
	return entries
}

func syncDashboard(ctx context.Context, path string, args []string, out io.Writer) error {
	if len(args) > 1 || len(args) == 1 && args[0] != "once" && args[0] != "clear" {
		return errors.New("usage: kozar mcp sync [once|clear]")
	}
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()
	previous := -1
	for {
		entries := []serverSummary{}
		if len(args) == 0 || args[0] != "clear" {
			reg, err := loadRegistry(path)
			if err != nil {
				return err
			}
			entries = inventoryEntries(reg)
		}
		if err := publishInventory(ctx, entries); err != nil {
			if ctx.Err() != nil {
				return nil
			}
			return err
		}
		if previous != len(entries) {
			if _, human := out.(humanWriter); human {
				if len(entries) == 0 {
					fmt.Fprintln(out, "Synced 0 CLI servers. The dashboard list for this login is empty.")
				} else {
					fmt.Fprintf(out, "Synced %d CLI %s to Kozar.\n", len(entries), plural(len(entries), "server"))
				}
				if previous < 0 && len(args) == 0 {
					fmt.Fprintln(out, "Syncing every 30 seconds. Press Ctrl+C to stop.")
				}
			} else if err := output(out, object{"synced": len(entries)}); err != nil {
				return err
			}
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

func publishInventory(ctx context.Context, entries []serverSummary) error {
	if len(entries) > 200 {
		return errors.New("dashboard sync supports up to 200 servers per login")
	}
	gateway := gatewayURL()
	if err := validateTarget(target{URL: gateway}); err != nil {
		return err
	}
	token, err := gatewayToken(gateway)
	if err != nil {
		return err
	}
	u, _ := url.Parse(gateway)
	endpoint := u.ResolveReference(&url.URL{Path: "/api/cli/servers"}).String()
	client := &http.Client{Transport: bearer{token, endpoint}, Timeout: 15 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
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
		return ctx.Err()
	}
	if err != nil {
		return errors.New("could not reach the dashboard. Check KOZAR_URL and your network connection")
	}
	res.Body.Close()
	if res.StatusCode == http.StatusUnauthorized {
		return errSignedOut
	}
	if res.StatusCode != http.StatusNoContent {
		return fmt.Errorf("dashboard sync failed (HTTP %d). Check your session with kozar auth status", res.StatusCode)
	}
	return nil
}
