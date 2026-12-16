package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

func newBridge() *mcp.Server {
	return mcp.NewServer(&mcp.Implementation{Name: "kozar-cli", Version: version}, &mcp.ServerOptions{Logger: silent})
}

func registerTools(server *mcp.Server, s *mcp.ClientSession, tools []*mcp.Tool, prefix string, scoped bool, timeout time.Duration) error {
	for _, tool := range tools {
		for _, schema := range []any{tool.InputSchema, tool.OutputSchema} {
			if schema == nil {
				continue
			}
			m, ok := schema.(map[string]any)
			if !ok || m["type"] != "object" {
				return fmt.Errorf("invalid schema for tool %q", tool.Name)
			}
		}
		if tool.InputSchema == nil || len(prefix+tool.Name) > 128 {
			return fmt.Errorf("cannot expose tool %q", tool.Name)
		}
	}
	for _, tool := range tools {
		exposed := *tool
		exposed.Name = prefix + tool.Name
		server.AddTool(&exposed, func(ctx context.Context, req *mcp.CallToolRequest) (*mcp.CallToolResult, error) {
			callCtx, cancel := context.WithTimeout(ctx, timeout)
			defer cancel()
			args := req.Params.Arguments
			if len(args) == 0 {
				args = json.RawMessage("{}")
			}
			call := &mcp.CallToolParams{Name: tool.Name, Arguments: args}
			if scoped {
				call.Name = "call_tool"
				call.Arguments = object{"name": tool.Name, "arguments": args}
			}
			res, err := s.CallTool(callCtx, call)
			if err != nil {
				return nil, errors.New("upstream MCP request failed")
			}
			return res, nil
		})
	}
	return nil
}

func addSession(ctx context.Context, server *mcp.Server, s *mcp.ClientSession, prefix string, timeout time.Duration) error {
	initCtx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()
	tools, err := listTools(initCtx, s)
	if err != nil {
		return err
	}
	return registerTools(server, s, tools, prefix, false, timeout)
}

func serve(ctx context.Context, s *mcp.ClientSession, timeout time.Duration) error {
	server := newBridge()
	if err := addSession(ctx, server, s, "", timeout); err != nil {
		return err
	}
	return server.Run(ctx, &mcp.StdioTransport{})
}

func serveRemote(ctx, initCtx context.Context, s *mcp.ClientSession, tools []*mcp.Tool, timeout time.Duration) error {
	for i, item := range tools {
		var schema mcp.Tool
		if err := gatewayData(initCtx, s, "get_tool_schema", object{"name": item.Name}, &schema); err != nil {
			return err
		}
		if schema.Name != item.Name {
			return errors.New("gateway returned a mismatched tool schema")
		}
		tools[i] = &schema
	}
	server := newBridge()
	if err := registerTools(server, s, tools, "", true, timeout); err != nil {
		return err
	}
	return server.Run(ctx, &mcp.StdioTransport{})
}

func serveCombined(ctx context.Context, gateway target, reg registry, names []string, timeout time.Duration) error {
	server := newBridge()
	connected := 0
	for _, name := range names {
		t, err := reg.lookup(name)
		if err != nil {
			return err
		}
		if err := validateTarget(t); err != nil {
			return err
		}
	}
	for _, name := range append(names, "") {
		t := gateway
		label, prefix := "gateway", ""
		if name != "" {
			t = reg[name]
			label = name
			prefix = "local." + name + "."
		}
		s, err := connect(ctx, t, name == "", timeout)
		if err == nil {
			defer s.Close()
			err = addSession(ctx, server, s, prefix, timeout)
		}
		if err != nil {
			fmt.Fprintf(os.Stderr, "kozar: %s unavailable: %v\n", label, err)
			continue
		}
		connected++
	}
	if connected == 0 {
		return errors.New("no servers available for the bridge")
	}
	return server.Run(ctx, &mcp.StdioTransport{})
}
