package main

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"regexp"
	"slices"
	"strings"
	"sync"
	"time"
	"unicode/utf16"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

type operation struct {
	*gateway
	envelope
	mu     sync.Mutex
	events []object
}

func (o *operation) record(e object) {
	o.mu.Lock()
	defer o.mu.Unlock()
	o.events = append(o.events, e)
}

const pending = "Approve this client’s permissions in Kozar under Agents, then refresh your tools."

var validName = regexp.MustCompile(`^[a-zA-Z0-9_.-]{1,128}$`)
var reserved = regexp.MustCompile(`_[a-f0-9]{16}$`)

func toolName(slug, name string) string {
	s := slug + "_" + name
	if validName.MatchString(s) && !reserved.MatchString(s) {
		return s
	}
	hash := sha256.Sum256([]byte(s))
	var prefix strings.Builder
	for _, c := range utf16.Encode([]rune(s)) {
		if prefix.Len() == 111 {
			break
		}
		if c < 128 && validName.MatchString(string(rune(c))) {
			prefix.WriteByte(byte(c))
		} else {
			prefix.WriteByte('_')
		}
	}
	return fmt.Sprintf("%s_%x", prefix.String(), hash[:8])
}
func text(value string, failed bool) *mcp.CallToolResult {
	return &mcp.CallToolResult{IsError: failed, Content: []mcp.Content{&mcp.TextContent{Text: value}}}
}
func data(value object) *mcp.CallToolResult {
	b, _ := json.Marshal(value)
	return text(string(b), false)
}
func definition(name, desc string, props object, required ...string) *mcp.Tool {
	schema := object{"type": "object", "properties": props, "additionalProperties": false}
	if len(required) > 0 {
		schema["required"] = required
	}
	return &mcp.Tool{Name: name, Description: desc, InputSchema: schema, Annotations: &mcp.ToolAnnotations{ReadOnlyHint: name != "call_tool"}}
}
func (o *operation) list() *mcp.ListToolsResult {
	out := &mcp.ListToolsResult{Tools: []*mcp.Tool{}}
	if !o.Approved {
		out.Meta = mcp.Meta{"kozar/permissions": pending}
		return out
	}
	name := object{"type": "string", "minLength": 1, "maxLength": 128}
	out.Tools = append(out.Tools,
		definition("search_tools", "Search available tools. Omit query and server to list servers. Use nextOffset for more results.", object{"query": object{"type": "string", "maxLength": 256}, "server": name, "offset": object{"type": "integer", "minimum": 0}}),
		definition("get_tool_schema", "Get the schema of a tool by its exact prefixed name.", object{"name": name}, "name"))
	if o.Run {
		out.Tools = append(out.Tools, definition("call_tool", "Run the exact tool returned by search_tools.", object{"name": name, "arguments": object{"type": "object"}}, "name"))
	}
	return out
}

func (o *operation) server() *mcp.Server {
	instructions := "Use search_tools and get_tool_schema to discover tools."
	if !o.Approved {
		instructions = pending
	} else if o.Run {
		instructions += " Use call_tool to execute them."
	} else {
		instructions += " This client has list-only access."
	}
	identity := o.Identity
	if identity == nil {
		identity = &mcp.Implementation{Name: "kozar", Title: "Kozar MCP", Version: version}
	}
	s := mcp.NewServer(identity, &mcp.ServerOptions{
		Instructions: instructions,
		Logger:       quiet,
		Capabilities: &mcp.ServerCapabilities{Tools: &mcp.ToolCapabilities{}},
	})
	// Dynamic prefixed names are accepted for clients with a cached tool list.
	s.AddReceivingMiddleware(func(next mcp.MethodHandler) mcp.MethodHandler {
		return func(ctx context.Context, method string, req mcp.Request) (mcp.Result, error) {
			switch method {
			case "tools/list":
				return o.list(), nil
			case "tools/call":
				return o.call(ctx, req.(*mcp.CallToolRequest).Params), nil
			}
			return next(ctx, method, req)
		}
	})
	return s
}

func (o *operation) call(ctx context.Context, p *mcp.CallToolParamsRaw) *mcp.CallToolResult {
	if !o.Approved {
		return text(pending, true)
	}
	invalid := text("Invalid tool arguments.", true)
	if p == nil {
		return invalid
	}
	args := map[string]json.RawMessage{}
	if len(p.Arguments) > 0 && (json.Unmarshal(p.Arguments, &args) != nil || args == nil) {
		return invalid
	}
	if p.Name == "search_tools" {
		return o.search(ctx, args)
	}
	inspect := p.Name == "get_tool_schema"
	if !inspect && !o.Run {
		return text("This client has list-only access.", true)
	}
	name := p.Name
	payload := p.Arguments
	if inspect || name == "call_tool" {
		if json.Unmarshal(args["name"], &name) != nil {
			return invalid
		}
		delete(args, "name")
		if !inspect {
			payload = args["arguments"]
			delete(args, "arguments")
		}
		if len(args) != 0 {
			return invalid
		}
	}
	if !validName.MatchString(name) {
		return invalid
	}
	var input map[string]json.RawMessage
	if len(payload) > 0 && (json.Unmarshal(payload, &input) != nil || input == nil) {
		return invalid
	}
	var matches []connection
	for _, c := range o.Connections {
		if strings.HasPrefix(name, c.Slug+"_") {
			matches = append(matches, c)
		}
	}
	missing := text("Tool unavailable. Search again with search_tools.", true)
	if len(matches) != 1 {
		return missing
	}
	c := matches[0]
	if inspect {
		tools, err := o.discover(ctx, c)
		if err != nil {
			return text("Could not load tools from "+c.Name+". Check its status in Kozar.", true)
		}
		for _, t := range tools {
			if toolName(c.Slug, t.Name) == name {
				result := object{"name": name, "description": t.Description, "inputSchema": t.InputSchema}
				if t.OutputSchema != nil {
					result["outputSchema"] = t.OutputSchema
				}
				if t.Annotations != nil {
					result["annotations"] = t.Annotations
				}
				return data(result)
			}
		}
		return missing
	}
	start := time.Now()
	result, err := o.remote.call(ctx, c, name, input)
	// Only initialization or listing can signal a safe refresh. Never
	// replay a tool invocation after a transport or execution failure.
	if errors.Is(err, reauthorize) {
		o.health(c, 0, err, "call")
		return text("Authorization required for "+c.Name+".", true)
	}
	outcome := "success"
	if err != nil || result == nil {
		outcome = "failed"
		o.health(c, 0, err, "call")
		result = text("Could not run tool on "+c.Name+". Check its status in Kozar.", true)
	} else if result.IsError {
		outcome = "tool_error"
	}
	log := object{
		"tool": name, "argumentCount": len(input), "sentAt": start.UTC(),
		"finishedAt": time.Now().UTC(), "durationMs": time.Since(start).Milliseconds(), "outcome": outcome,
	}
	if outcome != "failed" {
		log["response"] = responseSummary(result)
	}
	o.record(object{"id": c.ID, "log": log})
	return result
}

// Record shape only. Never log tool arguments, content or upstream errors.
func responseSummary(result *mcp.CallToolResult) object {
	types := []string{}
	for _, part := range result.Content {
		kind := "other"
		switch part.(type) {
		case *mcp.TextContent:
			kind = "text"
		case *mcp.ImageContent:
			kind = "image"
		case *mcp.AudioContent:
			kind = "audio"
		case *mcp.ResourceLink:
			kind = "resource_link"
		case *mcp.EmbeddedResource:
			kind = "resource"
		}
		if !slices.Contains(types, kind) {
			types = append(types, kind)
		}
	}
	return object{"count": len(result.Content), "types": types, "structured": result.StructuredContent != nil}
}
