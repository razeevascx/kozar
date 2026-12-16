package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"strings"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

type object = map[string]any

var toolError = errors.New("tool returned an error")

func output(w io.Writer, v any) error {
	if human, ok := w.(humanWriter); ok {
		return display(human.Writer, v)
	}
	enc := json.NewEncoder(w)
	enc.SetIndent("", "  ")
	return enc.Encode(v)
}

func listTools(ctx context.Context, s *mcp.ClientSession) ([]*mcp.Tool, error) {
	tools := []*mcp.Tool{}
	params := &mcp.ListToolsParams{}
	seen := map[string]bool{}
	for range 100 {
		page, err := s.ListTools(ctx, params)
		if err != nil {
			return nil, errors.New("could not list MCP tools")
		}
		if message, ok := page.Meta["kozar/permissions"].(string); ok && message != "" {
			return nil, errors.New("approve this client in Kozar under Agents")
		}
		if len(page.Tools)+len(tools) > 10000 {
			return nil, errors.New("too many tools")
		}
		for _, t := range page.Tools {
			if t == nil || t.Name == "" {
				return nil, errors.New("invalid tool definition")
			}
		}
		tools = append(tools, page.Tools...)
		if page.NextCursor == "" {
			return tools, nil
		}
		if seen[page.NextCursor] {
			break
		}
		seen[page.NextCursor] = true
		params.Cursor = page.NextCursor
	}
	return nil, errors.New("invalid MCP pagination")
}

func invoke(ctx context.Context, s *mcp.ClientSession, name string, args any, w io.Writer, unwrap bool) error {
	result, err := s.CallTool(ctx, &mcp.CallToolParams{Name: name, Arguments: args})
	if err != nil {
		return errors.New("MCP tool request failed")
	}
	if unwrap && !result.IsError && len(result.Content) == 1 {
		if text, ok := result.Content[0].(*mcp.TextContent); ok && json.Valid([]byte(text.Text)) {
			return output(w, json.RawMessage(text.Text))
		}
	}
	if err := output(w, result); err != nil {
		return err
	}
	if result.IsError {
		return toolError
	}
	return nil
}

func arguments(raw string, in io.Reader) (map[string]json.RawMessage, error) {
	const limit = 1 << 20
	if raw == "-" {
		data, err := io.ReadAll(io.LimitReader(in, limit+1))
		if err != nil {
			return nil, err
		}
		raw = string(data)
	}
	var args map[string]json.RawMessage
	if len(raw) > limit || json.Unmarshal([]byte(raw), &args) != nil || args == nil {
		return nil, errors.New("arguments must be one JSON object up to 1 MiB")
	}
	return args, nil
}

func execute(ctx context.Context, s *mcp.ClientSession, gateway bool, cmd string, params []string, in io.Reader, w io.Writer, timeout time.Duration, offset int) error {
	switch cmd {
	case "serve":
		return serve(ctx, s, timeout)
	case "test":
		return output(w, s.InitializeResult().ServerInfo)
	case "servers":
		return invoke(ctx, s, "search_tools", object{"offset": offset}, w, true)
	case "call":
		raw := "{}"
		if len(params) == 2 {
			raw = params[1]
		}
		args, err := arguments(raw, in)
		if err != nil {
			return err
		}
		if gateway {
			return invoke(ctx, s, "call_tool", object{"name": params[0], "arguments": args}, w, false)
		}
		return invoke(ctx, s, params[0], args, w, false)
	case "schema":
		if gateway {
			return invoke(ctx, s, "get_tool_schema", object{"name": params[0]}, w, true)
		}
	case "search":
		if gateway {
			return invoke(ctx, s, "search_tools", object{"query": params[0], "offset": offset}, w, true)
		}
	}
	tools, err := listTools(ctx, s)
	if err != nil {
		return err
	}
	if cmd == "tools" {
		return output(w, tools)
	}
	matches := []*mcp.Tool{}
	for _, t := range tools {
		if cmd == "schema" && t.Name == params[0] {
			return output(w, t)
		}
		if cmd == "search" && strings.Contains(strings.ToLower(t.Name+" "+t.Description), strings.ToLower(params[0])) {
			matches = append(matches, t)
		}
	}
	if cmd == "schema" {
		return fmt.Errorf("unknown tool %q", params[0])
	}
	return output(w, matches)
}

// Expose the selected server's tools over stdio, without opening a public port.
func serve(ctx context.Context, s *mcp.ClientSession, timeout time.Duration) error {
	initCtx, cancel := context.WithTimeout(ctx, timeout)
	tools, err := listTools(initCtx, s)
	cancel()
	if err != nil {
		return err
	}
	server := mcp.NewServer(&mcp.Implementation{Name: "kozar-cli", Version: version}, &mcp.ServerOptions{Logger: silent})
	for _, tool := range tools {
		server.AddTool(tool, func(ctx context.Context, req *mcp.CallToolRequest) (*mcp.CallToolResult, error) {
			callCtx, cancel := context.WithTimeout(ctx, timeout)
			defer cancel()
			args := req.Params.Arguments
			if len(args) == 0 {
				args = json.RawMessage("{}")
			}
			res, err := s.CallTool(callCtx, &mcp.CallToolParams{Name: tool.Name, Arguments: args})
			if err != nil {
				return nil, errors.New("upstream MCP request failed")
			}
			return res, nil
		})
	}
	return server.Run(ctx, &mcp.StdioTransport{})
}
