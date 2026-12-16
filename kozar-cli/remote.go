package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"regexp"
	"strings"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

type remoteServer struct{ Name, Slug string }
type remoteTool struct{ Name, Server, Description string }
type discoveryPage struct {
	Servers           []remoteServer
	Tools             []remoteTool
	NextOffset        *int
	FailedConnections []string
}

func gatewayData(ctx context.Context, s *mcp.ClientSession, operation string, args object, dest any) error {
	result, err := s.CallTool(ctx, &mcp.CallToolParams{Name: operation, Arguments: args})
	if err != nil || result.IsError || len(result.Content) != 1 {
		return fmt.Errorf("gateway %s failed. Check your connection and access in Agents", operation)
	}
	text, ok := result.Content[0].(*mcp.TextContent)
	if !ok || json.Unmarshal([]byte(text.Text), dest) != nil {
		return errors.New("invalid gateway response")
	}
	return nil
}

func discoverRemote(ctx context.Context, s *mcp.ClientSession, slug, query string) (discoveryPage, error) {
	var all discoveryPage
	offset := 0
	for range 100 {
		args := object{"offset": offset}
		if slug != "" {
			args["server"] = slug
		}
		if query != "" {
			args["query"] = query
		}
		var page discoveryPage
		if err := gatewayData(ctx, s, "search_tools", args, &page); err != nil {
			return all, err
		}
		if len(page.FailedConnections) > 0 {
			return all, fmt.Errorf("could not connect to %s. Check its status in Connections", clean(page.FailedConnections[0]))
		}
		if slug == "" && page.Servers == nil || slug != "" && page.Tools == nil {
			return all, errors.New("invalid gateway discovery response")
		}
		for _, tool := range page.Tools {
			if tool.Server != slug || tool.Name == "" {
				return all, errors.New("gateway returned a tool outside the selected server")
			}
		}
		all.Servers = append(all.Servers, page.Servers...)
		all.Tools = append(all.Tools, page.Tools...)
		if page.NextOffset == nil {
			return all, nil
		}
		if *page.NextOffset <= offset {
			break
		}
		offset = *page.NextOffset
	}
	return all, errors.New("invalid or excessive gateway pagination")
}

func remoteServers(ctx context.Context, timeout time.Duration) ([]remoteServer, error) {
	ctx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()
	s, err := connect(ctx, target{URL: gatewayURL()}, true, timeout)
	if err != nil {
		return nil, err
	}
	defer s.Close()
	page, err := discoverRemote(ctx, s, "", "")
	return page.Servers, err
}

func listServers(ctx context.Context, reg registry, timeout time.Duration, out io.Writer) error {
	rows := reg.summary()
	remote, err := remoteServers(ctx, timeout)
	signedOut := errors.Is(err, errSignedOut)
	if signedOut {
		err = nil
	}
	if _, human := out.(humanWriter); human {
		if writeErr := output(out, rows); writeErr != nil {
			return writeErr
		}
		fmt.Fprintln(out)
		empty := "  No remote servers connected."
		if signedOut {
			empty = "  Sign in with kozar auth login to see remote servers."
		} else if err != nil {
			empty = "  Remote servers unavailable."
		}
		if writeErr := displayRemote(out, remote, empty); writeErr != nil {
			return writeErr
		}
	} else {
		for _, server := range remote {
			rows = append(rows, serverSummary{Name: "remote:" + server.Slug, Transport: "gateway", DisplayName: server.Name})
		}
		if writeErr := output(out, rows); writeErr != nil {
			return writeErr
		}
	}
	if err != nil {
		return fmt.Errorf("remote list incomplete: %w", err)
	}
	return nil
}

var connectionSuffix = regexp.MustCompile(`^_[0-9a-f]{12}$`)

func matchesSlug(slug, name string) bool {
	// Match the display slug without allocating a copy for every server.
	const suffixLen = 1 + 12 // underscore followed by 12 lowercase hex digits
	i := len(slug) - suffixLen
	fullMatch := strings.EqualFold(slug, name)
	if i < 0 || slug[i] != '_' {
		return fullMatch
	}
	shortMatch := strings.EqualFold(slug[:i], name)
	if !shortMatch && !fullMatch {
		return false
	}
	if connectionSuffix.MatchString(slug[i:]) {
		return shortMatch
	}
	return fullMatch
}

func resolveRemote(servers []remoteServer, name string) (remoteServer, error) {
	var matches []remoteServer
	for _, server := range servers {
		if server.Slug == name {
			return server, nil
		}
		if strings.EqualFold(server.Name, name) || matchesSlug(server.Slug, name) {
			matches = append(matches, server)
		}
	}
	switch len(matches) {
	case 0:
		return remoteServer{}, fmt.Errorf("remote server %q is unavailable. Run kozar mcp servers to see approved servers", name)
	case 1:
		return matches[0], nil
	default:
		return remoteServer{}, fmt.Errorf("multiple remote servers match %q. Use the full name from kozar mcp list --json", name)
	}
}

func remoteTools(ctx context.Context, s *mcp.ClientSession, slug, query string) ([]*mcp.Tool, error) {
	servers, err := discoverRemote(ctx, s, "", "")
	if err != nil {
		return nil, err
	}
	server, err := resolveRemote(servers.Servers, slug)
	if err != nil {
		return nil, err
	}
	page, err := discoverRemote(ctx, s, server.Slug, query)
	if err != nil {
		return nil, err
	}
	tools := make([]*mcp.Tool, 0, len(page.Tools))
	for _, item := range page.Tools {
		tools = append(tools, &mcp.Tool{Name: item.Name, Description: item.Description})
	}
	return tools, nil
}

func executeRemote(ctx context.Context, s *mcp.ClientSession, slug, cmd string, params []string, in io.Reader, out io.Writer, timeout time.Duration) error {
	query := ""
	if cmd == "search" {
		query = params[0]
	}
	initCtx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()
	tools, err := remoteTools(initCtx, s, slug, query)
	if err != nil {
		return err
	}
	switch cmd {
	case "test":
		return output(out, &mcp.Implementation{Name: "remote:" + slug})
	case "tools", "search":
		return output(out, tools)
	case "serve":
		return serveRemote(ctx, initCtx, s, tools, timeout)
	}
	for _, tool := range tools {
		if tool.Name == params[0] {
			return execute(ctx, s, true, cmd, params, in, out, timeout, 0)
		}
	}
	return fmt.Errorf("tool %q is unavailable on remote:%s. Run kozar tools list --server remote:%s", params[0], slug, slug)
}
