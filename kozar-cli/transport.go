package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/exec"
	"strings"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

const publicGateway = "https://kozar.razeev.com/mcp"

var silent = slog.New(slog.DiscardHandler)

type bearer struct{ token, endpoint string }

func (b bearer) RoundTrip(req *http.Request) (*http.Response, error) {
	if req.URL.String() != b.endpoint {
		return nil, errors.New("unexpected MCP endpoint")
	}
	r := req.Clone(req.Context())
	if b.token != "" {
		r.Header.Set("Authorization", "Bearer "+b.token)
	}
	return http.DefaultTransport.RoundTrip(r)
}

// Only named, trusted executable arguments are passed to the OS. No shell or
// project environment is implicitly inherited by a local MCP process.
func childEnv(names []string) []string {
	keys := append([]string{"HOME", "USER", "PATH", "LANG", "TMPDIR", "TEMP", "TMP", "SystemRoot", "USERPROFILE", "APPDATA", "LOCALAPPDATA", "PATHEXT"}, names...)
	var env []string
	for _, key := range keys {
		if value, ok := os.LookupEnv(key); ok {
			env = append(env, key+"="+value)
		}
	}
	return env
}

func transport(ctx context.Context, t target, gateway bool) (mcp.Transport, error) {
	if err := validateTarget(t); err != nil {
		return nil, err
	}
	if len(t.Command) > 0 {
		cmd := exec.CommandContext(ctx, t.Command[0], t.Command[1:]...)
		cmd.Env = childEnv(t.Env)
		return &mcp.CommandTransport{Command: cmd, TerminateDuration: time.Second}, nil
	}
	var token string
	if gateway {
		var err error
		token, err = gatewayToken(t.URL)
		if err != nil {
			return nil, err
		}
	} else if t.TokenEnv != "" {
		if strings.EqualFold(t.TokenEnv, "KOZAR_TOKEN") {
			return nil, errors.New("KOZAR_TOKEN is reserved for the gateway")
		}
		token = os.Getenv(t.TokenEnv)
		if token == "" {
			return nil, errors.New("set " + t.TokenEnv + " before connecting")
		}
	}
	return httpTransport(t.URL, token), nil
}

func httpTransport(endpoint, token string) mcp.Transport {
	client := &http.Client{Transport: bearer{token, endpoint}, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }, Timeout: 115 * time.Second}
	return &mcp.StreamableClientTransport{Endpoint: endpoint, HTTPClient: client, MaxRetries: -1, DisableStandaloneSSE: true}
}

func connect(ctx context.Context, t target, isGateway bool, timeout time.Duration) (*mcp.ClientSession, error) {
	tr, err := transport(ctx, t, isGateway)
	if err != nil {
		return nil, err
	}
	return openSession(ctx, tr, len(t.Command) > 0, timeout)
}

func openSession(ctx context.Context, tr mcp.Transport, stdio bool, timeout time.Duration) (*mcp.ClientSession, error) {
	client := mcp.NewClient(&mcp.Implementation{Name: "kozar-cli", Version: version}, &mcp.ClientOptions{Logger: silent})
	initCtx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()
	session, err := client.Connect(initCtx, tr, nil)
	if err != nil {
		if ctx.Err() != nil {
			return nil, ctx.Err()
		}
		if stdio {
			return nil, errors.New("could not start the local MCP session. Check the executable, arguments and environment")
		}
		return nil, errors.New("could not connect to the MCP server. Check its URL and credentials")
	}
	return session, nil
}
