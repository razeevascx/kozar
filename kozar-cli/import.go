package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"maps"
	"net/url"
	"path/filepath"
	"slices"
	"strings"
	"time"
)

type importSkip struct {
	Name   string `json:"name"`
	Reason string `json:"reason"`
}

func importServers(ctx context.Context, servers map[string]json.RawMessage, dest string, opts clientOptions, out io.Writer) error {
	if opts.server != "" && servers[opts.server] == nil {
		return errors.New("that server was not found in the client configuration")
	}
	reg, err := loadRegistry(dest)
	if err != nil {
		return err
	}
	added := []string{}
	skipped := []importSkip{}
	for _, name := range slices.Sorted(maps.Keys(servers)) {
		if opts.server != "" && opts.server != name {
			continue
		}
		t, reason := importTarget(name, servers[name])
		if _, ok := reg[name]; ok {
			reason = "already saved"
		}
		if reason != "" {
			skipped = append(skipped, importSkip{name, reason})
			continue
		}
		reg[name] = t
		added = append(added, name)
	}
	if len(added) > 0 && !opts.dry {
		if err := saveRegistry(dest, reg); err != nil {
			return err
		}
	}
	syncStatus := "skipped"
	var syncErr error
	if !opts.dry && !opts.local && len(added) > 0 {
		syncCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
		syncErr = publishInventory(syncCtx, inventoryEntries(reg))
		cancel()
		syncStatus = "synced"
		if syncErr != nil {
			syncStatus = "failed"
		}
	}
	if opts.json {
		return output(out, object{"dryRun": opts.dry, "servers": added, "skipped": skipped, "dashboard": syncStatus})
	}
	if len(added) == 0 {
		fmt.Fprintln(out, "No new servers to import.")
	} else {
		verb := "Imported"
		if opts.dry {
			verb = "Would import"
		}
		fmt.Fprintf(out, "%s %s\n", verb, strings.Join(added, ", "))
		if !opts.dry {
			fmt.Fprintln(out, "Run kozar mcp list --local to see saved servers.")
		}
	}
	if syncErr != nil {
		fmt.Fprintf(out, "Saved on this device. Dashboard sync failed: %s. Run kozar mcp sync once to retry.\n", syncErr)
	} else if syncStatus == "synced" {
		fmt.Fprintln(out, "Updated Connections. Run kozar mcp sync for live updates.")
	}
	for _, skip := range skipped {
		fmt.Fprintf(out, "Skipped %s — %s\n", clean(skip.Name), skip.Reason)
	}
	return nil
}

func importTarget(name string, raw []byte) (target, string) {
	if strings.EqualFold(name, "kozar") {
		return target{}, "Kozar gateway"
	}
	if !namePattern.MatchString(name) {
		return target{}, "use a short name with letters, digits, hyphens or underscores"
	}
	fields, err := jsonFields(raw)
	if err != nil {
		return target{}, "invalid server configuration"
	}
	// Never silently discard credentials, working directories or execution restrictions.
	for key := range fields {
		switch key {
		case "url", "httpUrl", "command", "args", "type", "enabled", "disabled", "bearer_token_env_var":
		case "env", "headers", "http_headers", "env_http_headers", "env_vars":
			if string(fields[key]) == "{}" || string(fields[key]) == "[]" {
				continue
			}
			return target{}, "set credentials separately using kozar mcp add --env or --token-env"
		default:
			return target{}, "unsupported settings. Review the entry and use kozar mcp add"
		}
	}
	var s struct {
		URL, HTTPURL, Command, Type string
		Args                        []string
		Enabled                     *bool
		Disabled                    bool
		TokenEnv                    string `json:"bearer_token_env_var"`
	}
	if json.Unmarshal(raw, &s) != nil || s.URL != "" && s.HTTPURL != "" {
		return target{}, "invalid server configuration"
	}
	if s.Disabled || s.Enabled != nil && !*s.Enabled {
		return target{}, "disabled in the client"
	}
	t := target{URL: s.URL, TokenEnv: s.TokenEnv}
	if s.HTTPURL != "" {
		t.URL = s.HTTPURL
	}
	if s.Command != "" {
		if s.Type != "" && s.Type != "stdio" {
			return target{}, "unsupported transport"
		}
		if strings.EqualFold(strings.TrimSuffix(filepath.Base(s.Command), ".exe"), "kozar") {
			return target{}, "Kozar bridge"
		}
		t.Command = append([]string{s.Command}, s.Args...)
	} else {
		if len(s.Args) > 0 || s.Type != "" && s.Type != "http" && s.Type != "streamable-http" {
			return target{}, "unsupported transport"
		}
		if t.URL == gatewayURL() || t.URL == publicGateway {
			return target{}, "Kozar gateway"
		}
		u, err := url.Parse(t.URL)
		if err != nil || u.RawQuery != "" || u.User != nil || strings.EqualFold(t.TokenEnv, "KOZAR_TOKEN") {
			return target{}, "review URL and credentials manually"
		}
	}
	if err := validateTarget(t); err != nil {
		return target{}, "unsupported server address or command"
	}
	return t, ""
}
