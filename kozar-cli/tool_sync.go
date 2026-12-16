package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"regexp"
	"time"

	"golang.org/x/sync/errgroup"
)

var dashboardToolName = regexp.MustCompile(`^[a-zA-Z0-9_.-]{1,128}$`)

func discoverToolNames(ctx context.Context, t target, timeout time.Duration) ([]string, error) {
	ctx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()
	s, err := connect(ctx, t, false, timeout)
	if err != nil {
		return nil, err
	}
	defer s.Close()
	tools, err := listTools(ctx, s)
	if err != nil {
		return nil, err
	}
	names := make([]string, 0, len(tools))
	seen := make(map[string]bool, len(tools))
	for _, tool := range tools {
		if !dashboardToolName.MatchString(tool.Name) {
			return nil, errors.New("unsupported tool name")
		}
		if !seen[tool.Name] {
			names = append(names, tool.Name)
			seen[tool.Name] = true
		}
	}
	return names, nil
}

func clientToolNames(in io.Reader) ([]string, error) {
	const limit = 1 << 20
	body, err := io.ReadAll(io.LimitReader(in, limit+1))
	var names []string
	if err != nil || len(body) > limit || json.Unmarshal(body, &names) != nil || names == nil || len(names) > 10000 {
		return nil, errors.New("expected a JSON array of tool names up to 1 MiB")
	}
	seen := make(map[string]bool, len(names))
	for _, name := range names {
		if !dashboardToolName.MatchString(name) || seen[name] {
			return nil, errors.New("expected unique MCP tool names")
		}
		seen[name] = true
	}
	return names, nil
}

func syncToolNames(ctx context.Context, path, selected string, timeout time.Duration, out io.Writer, clientInput io.Reader) error {
	reg, err := loadRegistry(path)
	if err != nil {
		return err
	}
	entries := inventoryEntries(reg)
	if len(entries) == 0 {
		return errors.New("no saved servers to check")
	}
	if len(entries) > 200 {
		return errors.New("dashboard sync supports up to 200 servers per login")
	}
	if selected != "" {
		if _, err := reg.lookup(selected); err != nil {
			return err
		}
		if err := validateTarget(reg[selected]); err != nil {
			return err
		}
	}
	if _, err := gatewayToken(gatewayURL()); err != nil {
		return err
	}
	if clientInput != nil {
		names, err := clientToolNames(clientInput)
		if err != nil {
			return err
		}
		for i := range entries {
			if entries[i].Name == selected {
				entries[i].Tools = &names
				entries[i].ClientTools = true
				return reportToolNames(ctx, entries, out)
			}
		}
		return errors.New("choose a saved server with --server NAME")
	}
	var group errgroup.Group
	group.SetLimit(bridgeConcurrency)
	for i := range entries {
		entry := &entries[i]
		if selected != "" && selected != entry.Name {
			continue
		}
		group.Go(func() error {
			names, err := discoverToolNames(ctx, reg[entry.Name], timeout)
			if err != nil {
				entry.ToolsUnavailable = true
			} else {
				entry.Tools = &names
			}
			return nil
		})
	}
	group.Wait()
	if ctx.Err() != nil {
		return ctx.Err()
	}
	return reportToolNames(ctx, entries, out)
}

func reportToolNames(ctx context.Context, entries []serverSummary, out io.Writer) error {
	if err := publishInventory(ctx, entries); err != nil {
		return err
	}
	if _, human := out.(humanWriter); !human {
		return output(out, entries)
	}
	for _, entry := range entries {
		if entry.ToolsUnavailable {
			fmt.Fprintf(out, "%s: tools unavailable. Run kozar mcp test %s to check the connection.\n", entry.Name, entry.Name)
		}
		if entry.Tools != nil {
			n := len(*entry.Tools)
			fmt.Fprintf(out, "%s: %d %s\n", entry.Name, n, plural(n, "tool"))
		}
	}
	_, err := fmt.Fprintln(out, "Updated tool lists in Connections.")
	return err
}
