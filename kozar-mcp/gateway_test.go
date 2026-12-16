package main

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"net/netip"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

const secret = "local-fixture-0000000000000000000000000"

func signature(raw []byte, ts int64) string {
	stamp := fmt.Sprintf("%d.%032x", ts, ts)
	mac := hmac.New(sha256.New, []byte(secret))
	fmt.Fprint(mac, "POST /mcp\n"+stamp+"\n")
	mac.Write(raw)
	return fmt.Sprintf("%s.%x", stamp, mac.Sum(nil))
}
func TestHandoff(t *testing.T) {
	v := verifier{secret: []byte(secret)}
	raw := []byte("body")
	sig := signature(raw, 100)
	if v.accept("", raw, 100) || v.accept(sig, []byte("different"), 100) || v.accept(sig, raw, 131) || v.accept(sig, raw, 94) || !v.accept(sig, raw, 100) || v.accept(sig, raw, 100) {
		t.Fatal("signature, freshness or replay check failed")
	}
}

type transportFunc func(*http.Request) (*http.Response, error)

func (f transportFunc) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func TestProtocol(t *testing.T) {
	// Exercise the real downstream handler and upstream SDK client without a socket.
	var calls atomic.Int32
	srv := mcp.NewServer(&mcp.Implementation{Name: "example", Version: "1"}, nil)
	srv.AddTool(&mcp.Tool{Name: "echo", InputSchema: object{"type": "object"}, Description: "Echo words"}, func(_ context.Context, r *mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		calls.Add(1)
		return text(string(r.Params.Arguments), false), nil
	})
	h := mcp.NewStreamableHTTPHandler(func(*http.Request) *mcp.Server { return srv }, &mcp.StreamableHTTPOptions{Stateless: true, JSONResponse: true})
	rt := transportFunc(func(r *http.Request) (*http.Response, error) {
		if r.Header.Get("Authorization") != "Bearer upstream-fixture" || r.Header.Get("X-Kozar-Signature") != "" {
			return nil, deniedTest
		}
		if r.Body != nil {
			defer r.Body.Close()
		}
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		return w.Result(), nil
	})
	c := connection{ID: "1", Name: "Demo", Slug: "demo", URL: "https://example.com/mcp", Header: "Authorization", Value: "Bearer upstream-fixture"}
	for _, tc := range []struct {
		method, params, want string
		approved, run        bool
	}{
		{"initialize", `{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"test","version":"1"}}`, "kozar", true, true},
		{"tools/list", "{}", "kozar/permissions", false, false},
		{"tools/list", "{}", "search_tools", true, false},
		{"tools/list", "{}", "call_tool", true, true},
		{"tools/call", `{"name":"search_tools","arguments":{}}`, "servers", true, false},
		{"tools/call", `{"name":"search_tools","arguments":{"query":"words"}}`, "demo_echo", true, false},
		{"tools/call", `{"name":"get_tool_schema","arguments":{"name":"demo_echo"}}`, "inputSchema", true, false},
		{"tools/call", `{"name":"call_tool","arguments":{"name":"demo_echo"}}`, "list-only", true, false},
		{"tools/call", `{"name":"demo_echo","arguments":{}}`, "list-only", true, false},
		{"tools/call", `{"name":"call_tool","arguments":{"name":"other_echo"}}`, "unavailable", true, true},
		{"tools/call", `{"name":"call_tool","arguments":{"name":"demo_echo","arguments":{"word":"hello"}}}`, "hello", true, true},
	} {
		g := gateway{auth: verifier{secret: []byte(secret)}, remote: &remote{transport: rt}}
		e := envelope{User: "user_a", Approved: tc.approved, Run: tc.run, Connections: []connection{c}, ContentType: "application/json", Accept: "application/json, text/event-stream", Message: json.RawMessage(fmt.Sprintf(`{"jsonrpc":"2.0","id":1,"method":%q,"params":%s}`, tc.method, tc.params))}
		body, err := json.Marshal(e)
		if err != nil {
			t.Fatal(err)
		}
		r := httptest.NewRequest("POST", "/mcp", bytes.NewReader(body))
		r.Header.Set("X-Kozar-Signature", signature(body, time.Now().Unix()))
		w := httptest.NewRecorder()
		g.ServeHTTP(w, r)
		var result struct {
			Status int
			Body   string
		}
		if json.Unmarshal(w.Body.Bytes(), &result) != nil || result.Status != 200 || !strings.Contains(result.Body, tc.want) || strings.Contains(result.Body, "upstream-fixture") || (!tc.run && strings.Contains(result.Body, "call_tool")) {
			t.Errorf("%s %s: %s", tc.method, tc.want, w.Body.String())
		}
	}
	if calls.Load() != 1 {
		t.Errorf("got %d calls", calls.Load())
	}
}

var deniedTest = fmt.Errorf("unexpected upstream request")

type fake struct{ count atomic.Int32 }

func (f *fake) list(_ context.Context, c connection) ([]*mcp.Tool, error) {
	f.count.Add(1)
	if c.Slug == "broken" {
		return nil, io.EOF
	}
	return []*mcp.Tool{{Name: "read", Description: "Read items"}}, nil
}
func (f *fake) call(context.Context, connection, string, map[string]json.RawMessage) (*mcp.CallToolResult, error) {
	return nil, io.EOF
}
func TestCacheAndFailureIsolation(t *testing.T) {
	f := new(fake)
	g := &gateway{remote: f}
	c := connection{Slug: "demo", Name: "Demo", ID: "1", Value: "a"}
	o := &operation{gateway: g, envelope: envelope{User: "alice", Connections: []connection{c, {Slug: "broken", Name: "Offline"}}}}
	var wg sync.WaitGroup
	for range 20 {
		wg.Go(func() { _, _ = o.discover(t.Context(), c) })
	}
	wg.Wait()
	if f.count.Load() != 1 {
		t.Fatal("not coalesced")
	}
	for range 2 {
		result := o.search(t.Context(), map[string]json.RawMessage{"query": json.RawMessage(`"read"`)})
		s := result.Content[0].(*mcp.TextContent).Text
		if !strings.Contains(s, "demo_read") || !strings.Contains(s, "Offline") {
			t.Fatal(s)
		}
	}
	o.User = "bob"
	_, _ = o.discover(t.Context(), c)
	c.Value = "b"
	_, _ = o.discover(t.Context(), c)
	if f.count.Load() != 5 {
		t.Fatalf("expected retries and isolated cache, got %d", f.count.Load())
	}
}
func TestAddressPolicy(t *testing.T) {
	for _, ip := range []string{"127.0.0.1", "10.0.0.1", "169.254.169.254", "192.168.0.1", "::1", "::ffff:127.0.0.1", "fc00::1", "2001:db8::1", "100.64.1.1"} {
		if public(netip.MustParseAddr(ip)) {
			t.Errorf("unexpected public address %s", ip)
		}
	}
	if !public(netip.MustParseAddr("1.1.1.1")) {
		t.Fatal("public address rejected")
	}
}

func TestPaginationAndOutputSchema(t *testing.T) {
	items := make([]object, 21)
	if page(items, 0, "tools")["nextOffset"] != 20 || page(items, 20, "tools")["nextOffset"] != nil || len(page(items, 22, "tools")["tools"].([]object)) != 0 {
		t.Fatal("invalid pagination")
	}
	schema := object{"type": "object", "required": []string{"count"}}
	if validateOutput(schema, object{"count": 1}) != nil || validateOutput(schema, object{}) == nil || validateOutput(schema, nil) == nil {
		t.Fatal("invalid output schema handling")
	}
}

func TestToolNames(t *testing.T) {
	if toolName("demo", "echo") != "demo_echo" {
		t.Fatal("plain name mismatch")
	}
	for _, name := range []string{"read files", strings.Repeat("x", 200), "echo_0123456789abcdef"} {
		safe := toolName("demo", name)
		if !validName.MatchString(safe) || !reserved.MatchString(safe) || safe == "demo_"+name {
			t.Fatal("expected a disambiguated tool name")
		}
	}
}
