package main

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"strings"
	"sync/atomic"
	"time"

	"github.com/google/jsonschema-go/jsonschema"
	"github.com/modelcontextprotocol/go-sdk/mcp"
)

type upstream interface {
	list(context.Context, connection) ([]*mcp.Tool, error)
	call(context.Context, connection, string, map[string]json.RawMessage) (*mcp.CallToolResult, error)
}

var unreachable = errors.New("upstream unavailable")
var reauthorize = errors.New("authorization required")

var blocked = []netip.Prefix{}

func init() {
	for _, s := range strings.Fields("0.0.0.0/8 100.64.0.0/10 192.0.0.0/16 192.88.99.0/24 198.18.0.0/15 198.51.100.0/24 203.0.113.0/24 240.0.0.0/4 2001::/23 2001:db8::/32 2002::/16 3fff::/16") {
		blocked = append(blocked, netip.MustParsePrefix(s))
	}
}
func public(ip netip.Addr) bool {
	ip = ip.Unmap()
	if !ip.IsGlobalUnicast() || ip.IsPrivate() || ip.Zone() != "" {
		return false
	}
	if ip.Is6() && ip.As16()[0]>>5 != 1 {
		return false
	}
	for _, p := range blocked {
		if p.Contains(ip) {
			return false
		}
	}
	return true
}

// Resolve at dial time, reject mixed answers and dial the checked address.
// net/http still uses the original hostname for TLS certificate verification.
func dialPublic(ctx context.Context, network, address string) (net.Conn, error) {
	host, port, err := net.SplitHostPort(address)
	if err != nil {
		return nil, unreachable
	}
	ips, err := net.DefaultResolver.LookupNetIP(ctx, "ip", host)
	if err != nil || len(ips) == 0 {
		return nil, unreachable
	}
	for _, ip := range ips {
		if !public(ip) {
			return nil, unreachable
		}
	}
	d := net.Dialer{Timeout: 8 * time.Second}
	for _, ip := range ips {
		conn, err := d.DialContext(ctx, network, net.JoinHostPort(ip.String(), port))
		if err == nil {
			return conn, nil
		}
	}
	return nil, unreachable
}

type remote struct{ transport http.RoundTripper }

func newRemote() *remote {
	return &remote{&http.Transport{DialContext: dialPublic, TLSHandshakeTimeout: 10 * time.Second, ResponseHeaderTimeout: 30 * time.Second, IdleConnTimeout: 60 * time.Second, MaxIdleConns: 64, MaxResponseHeaderBytes: 64 << 10}}
}

type authenticated struct {
	base     http.RoundTripper
	c        connection
	rejected atomic.Bool
}
type limitedBody struct {
	io.Reader
	io.Closer
}

func (a *authenticated) RoundTrip(r *http.Request) (*http.Response, error) {
	if r.URL.String() != a.c.URL {
		return nil, unreachable
	}
	req := r.Clone(r.Context())
	if a.c.Header != "" {
		req.Header.Set(a.c.Header, a.c.Value)
	}
	res, err := a.base.RoundTrip(req)
	if err != nil {
		return nil, unreachable
	}
	if res.StatusCode == 401 {
		a.rejected.Store(true)
	}
	res.Body = limitedBody{io.LimitReader(res.Body, 8<<20), res.Body}
	return res, nil
}

func (r *remote) session(ctx context.Context, c connection, fn func(context.Context, *mcp.ClientSession, []*mcp.Tool) error) error {
	if c.Unavailable {
		return reauthorize
	}
	u, err := url.Parse(c.URL)
	if err != nil || u.Scheme != "https" || u.Hostname() == "" || u.User != nil || strings.Contains(c.URL, "#") {
		return unreachable
	}
	host := strings.ToLower(strings.TrimSuffix(u.Hostname(), "."))
	if host == "localhost" || strings.HasSuffix(host, ".localhost") || strings.HasSuffix(host, ".local") || strings.HasSuffix(host, ".internal") {
		return unreachable
	}
	ctx, cancel := context.WithTimeout(ctx, 60*time.Second)
	defer cancel()
	auth := &authenticated{base: r.transport, c: c}
	client := mcp.NewClient(&mcp.Implementation{Name: "kozar", Version: "0.1.0"}, &mcp.ClientOptions{Logger: quiet})
	session, err := client.Connect(ctx, &mcp.StreamableClientTransport{Endpoint: c.URL, DisableStandaloneSSE: true, MaxRetries: -1, MaxEventSize: 8 << 20, HTTPClient: &http.Client{
		Transport: auth, Timeout: 30 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
	}}, nil)
	if err != nil {
		if auth.rejected.Load() {
			return reauthorize
		}
		return unreachable
	}
	defer session.Close()
	tools := []*mcp.Tool{}
	seen := map[string]bool{}
	params := &mcp.ListToolsParams{}
	for range 100 {
		page, err := session.ListTools(ctx, params)
		if err != nil {
			if auth.rejected.Load() {
				return reauthorize
			}
			return unreachable
		}
		if len(tools)+len(page.Tools) > 10000 {
			return unreachable
		}
		for _, t := range page.Tools {
			if t == nil || t.Name == "" {
				return unreachable
			}
		}
		tools = append(tools, page.Tools...)
		if page.NextCursor == "" {
			return fn(ctx, session, tools)
		}
		if seen[page.NextCursor] {
			return unreachable
		}
		seen[page.NextCursor] = true
		params.Cursor = page.NextCursor
	}
	return unreachable
}
func (r *remote) list(ctx context.Context, c connection) (out []*mcp.Tool, err error) {
	err = r.session(ctx, c, func(_ context.Context, _ *mcp.ClientSession, tools []*mcp.Tool) error { out = tools; return nil })
	return
}
func (r *remote) call(ctx context.Context, c connection, name string, args map[string]json.RawMessage) (out *mcp.CallToolResult, err error) {
	if args == nil {
		args = map[string]json.RawMessage{}
	}
	err = r.session(ctx, c, func(ctx context.Context, s *mcp.ClientSession, tools []*mcp.Tool) error {
		for _, t := range tools {
			if toolName(c.Slug, t.Name) == name {
				var e error
				out, e = s.CallTool(ctx, &mcp.CallToolParams{Name: t.Name, Arguments: args})
				if e != nil || out == nil {
					return unreachable
				}
				if !out.IsError && t.OutputSchema != nil {
					return validateOutput(t.OutputSchema, out.StructuredContent)
				}
				return nil
			}
		}
		return unreachable
	})
	return
}

// Resolve only local schema references; never fetch schemas from the network.
func validateOutput(raw, value any) error {
	if value == nil {
		return unreachable
	}
	data, err := json.Marshal(raw)
	if err != nil {
		return unreachable
	}
	var schema jsonschema.Schema
	if json.Unmarshal(data, &schema) != nil {
		return unreachable
	}
	resolved, err := schema.Resolve(nil)
	if err != nil || resolved.Validate(value) != nil {
		return unreachable
	}
	return nil
}
