package main

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"strings"
	"sync"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

type catalog struct {
	tools   []*mcp.Tool
	expires time.Time
	ready   chan struct{}
	err     error
}
type catalogCache struct {
	mu      sync.Mutex
	entries map[[32]byte]*catalog
}

func (o *operation) health(c connection, count int, err error, event string) {
	status := "connected"
	if errors.Is(err, reauthorize) {
		status = "authorization_required"
	} else if err != nil {
		status = "error"
	}
	o.record(object{"id": c.ID, "status": status, "count": count, "event": event})
}

// Cache metadata only. Scope the digest to the owner and exact upstream
// configuration, including credential rotation. Never retain the raw key.
func (o *operation) discover(ctx context.Context, c connection) ([]*mcp.Tool, error) {
	raw, _ := json.Marshal([]any{o.User, c})
	key := sha256.Sum256(raw)
	cache := &o.cache
	cache.mu.Lock()
	if cache.entries == nil {
		cache.entries = make(map[[32]byte]*catalog)
	}
	now := time.Now()
	for k, v := range cache.entries {
		if !v.expires.IsZero() && now.After(v.expires) {
			delete(cache.entries, k)
		}
	}
	if hit := cache.entries[key]; hit != nil {
		cache.mu.Unlock()
		select {
		case <-ctx.Done():
			return nil, ctx.Err()
		case <-hit.ready:
			return hit.tools, hit.err
		}
	}
	entry := &catalog{ready: make(chan struct{})}
	if len(cache.entries) >= 64 {
		for k, v := range cache.entries {
			if !v.expires.IsZero() {
				delete(cache.entries, k)
				break
			}
		}
	}
	if len(cache.entries) < 64 {
		cache.entries[key] = entry
	}
	cache.mu.Unlock()
	tools, err := o.remote.list(ctx, c)
	o.health(c, len(tools), err, "discovery")
	encoded, marshalErr := json.Marshal(tools)
	cache.mu.Lock()
	entry.tools, entry.err = tools, err
	if cache.entries[key] == entry {
		if err != nil || marshalErr != nil || len(encoded) > 512<<10 {
			delete(cache.entries, key)
		} else {
			entry.expires = time.Now().Add(30 * time.Second)
		}
	}
	close(entry.ready)
	cache.mu.Unlock()
	return tools, err
}

func page(items []object, offset int, key string) object {
	start := min(offset, len(items))
	end := min(start+20, len(items))
	var next any
	if end < len(items) {
		next = end
	}
	return object{key: items[start:end], "total": len(items), "nextOffset": next}
}

func (o *operation) search(ctx context.Context, args map[string]json.RawMessage) *mcp.CallToolResult {
	var query, server string
	var offset int
	invalid := text("Expected optional query, server slug and nonnegative offset.", true)
	for k, v := range args {
		if string(v) == "null" {
			return invalid
		}
		switch k {
		case "query":
			if json.Unmarshal(v, &query) != nil || len([]rune(query)) > 256 {
				return invalid
			}
		case "server":
			if json.Unmarshal(v, &server) != nil || len(server) > 128 || strings.TrimSpace(server) == "" {
				return invalid
			}
		case "offset":
			if json.Unmarshal(v, &offset) != nil || offset < 0 {
				return invalid
			}
		default:
			return invalid
		}
	}
	query = strings.TrimSpace(query)
	server = strings.TrimSpace(server)
	items := []object{}
	if query == "" && server == "" {
		for _, c := range o.Connections {
			items = append(items, object{"name": c.Name, "slug": c.Slug})
		}
		return data(page(items, offset, "servers"))
	}
	var selected []connection
	for _, c := range o.Connections {
		if server == "" || c.Slug == server {
			selected = append(selected, c)
		}
	}
	type batch struct {
		tools []*mcp.Tool
		err   error
	}
	results := make([]batch, len(selected))
	jobs := make(chan int)
	var workers sync.WaitGroup
	for range min(len(selected), 6) {
		workers.Go(func() {
			for i := range jobs {
				if ctx.Err() != nil {
					results[i].err = ctx.Err()
					continue
				}
				results[i].tools, results[i].err = o.discover(ctx, selected[i])
			}
		})
	}
	for i := range selected {
		jobs <- i
	}
	close(jobs)
	workers.Wait()
	failures := []string{}
	terms := strings.Fields(strings.ToLower(query))
	seen := map[string]bool{}
	for i, b := range results {
		c := selected[i]
		if b.err != nil {
			failures = append(failures, c.Name)
			continue
		}
	tools:
		for _, t := range b.tools {
			name := toolName(c.Slug, t.Name)
			if seen[name] {
				continue
			}
			haystack := strings.ToLower(strings.Join([]string{c.Name, name, t.Name, t.Title, t.Description}, " "))
			for _, term := range terms {
				if !strings.Contains(haystack, term) {
					continue tools
				}
			}
			seen[name] = true
			desc := []rune(t.Description)
			if len(desc) == 0 {
				desc = []rune(t.Title)
			}
			items = append(items, object{"name": name, "server": c.Slug, "description": string(desc[:min(len(desc), 220)])})
		}
	}
	result := page(items, offset, "tools")
	result["failedConnections"] = failures
	return data(result)
}
