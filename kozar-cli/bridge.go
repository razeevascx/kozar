package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"
	"golang.org/x/sync/errgroup"
)

const bridgeConcurrency = 4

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

func sessionTools(ctx context.Context, s *mcp.ClientSession, timeout time.Duration) ([]*mcp.Tool, error) {
	initCtx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()
	return listTools(initCtx, s)
}

func serve(ctx context.Context, s *mcp.ClientSession, timeout time.Duration) error {
	server := newBridge()
	tools, err := sessionTools(ctx, s, timeout)
	if err != nil {
		return err
	}
	if err := registerTools(server, s, tools, "", false, timeout); err != nil {
		return err
	}
	return server.Run(ctx, &mcp.StdioTransport{})
}

func serveRemote(ctx, initCtx context.Context, s *mcp.ClientSession, tools []*mcp.Tool, timeout time.Duration) error {
	if err := loadSchemas(initCtx, s, tools); err != nil {
		return err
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
	// Discover independent servers in parallel, then register them in CLI order.
	type result struct {
		session *mcp.ClientSession
		tools   []*mcp.Tool
		err     error
	}
	targets := append(names, "")
	results := make([]result, len(targets))
	var group errgroup.Group
	group.SetLimit(bridgeConcurrency)
	for i, name := range targets {
		group.Go(func() error {
			t := gateway
			if name != "" {
				t = reg[name]
			}
			r := &results[i]
			r.session, r.err = connect(ctx, t, name == "", timeout)
			if r.err == nil {
				r.tools, r.err = sessionTools(ctx, r.session, timeout)
			}
			// A failed server must not cancel discovery on the others.
			return nil
		})
	}
	group.Wait()
	for i, name := range targets {
		label, prefix := "gateway", ""
		if name != "" {
			label, prefix = name, "local."+name+"."
		}
		r := results[i]
		if r.session != nil {
			defer r.session.Close()
		}
		err := r.err
		if err == nil {
			err = registerTools(server, r.session, r.tools, prefix, false, timeout)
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

func loadSchemas(initCtx context.Context, s *mcp.ClientSession, tools []*mcp.Tool) error {
	group, ctx := errgroup.WithContext(initCtx)
	group.SetLimit(bridgeConcurrency)
	for i, item := range tools {
		if ctx.Err() != nil {
			break
		}
		group.Go(func() error {
			if err := ctx.Err(); err != nil {
				return err
			}
			var schema mcp.Tool
			if err := gatewayData(ctx, s, "get_tool_schema", object{"name": item.Name}, &schema); err != nil {
				return err
			}
			if schema.Name != item.Name {
				return errors.New("gateway returned a mismatched tool schema")
			}
			tools[i] = &schema
			return nil
		})
	}
	if err := group.Wait(); err != nil {
		return err
	}
	return initCtx.Err()
}
