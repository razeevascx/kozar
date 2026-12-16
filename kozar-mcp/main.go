// kozar-mcp is the private execution service behind the authenticated Next.js route.
package main

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"log"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

type object = map[string]any

// Only Next.js constructs this envelope. No Clerk token or refresh token crosses
// the boundary. Connections have already been filtered by owner and client.
type envelope struct {
	Identity                     *mcp.Implementation
	User                         string
	Approved, Run                bool
	Connections                  []connection
	Message                      json.RawMessage
	Version, Accept, ContentType string
}
type connection struct {
	ID, Name, Slug, URL, Header, Value string
	Unavailable                        bool
}
type gateway struct {
	auth   verifier
	remote upstream
	cache  catalogCache
}

var quiet = slog.New(slog.DiscardHandler)

func main() {
	secret := os.Getenv("KOZAR_MCP_SECRET")
	if len(secret) < 32 {
		log.Fatal("KOZAR_MCP_SECRET must contain at least 32 bytes")
	}
	addr := os.Getenv("LISTEN_ADDR")
	if addr == "" {
		addr = "127.0.0.1:8080"
	}
	g := &gateway{auth: verifier{secret: []byte(secret)}, remote: newRemote()}
	srv := http.Server{Addr: addr, Handler: g, ReadTimeout: 15 * time.Second, ReadHeaderTimeout: 5 * time.Second, WriteTimeout: 115 * time.Second, IdleTimeout: 60 * time.Second}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	done := make(chan struct{})
	go func() {
		<-ctx.Done()
		c, cancel := context.WithTimeout(context.Background(), 20*time.Second)
		defer cancel()
		_ = srv.Shutdown(c)
		close(done)
	}()
	log.Printf("kozar-mcp listening on %s", addr)
	if err := srv.ListenAndServe(); err != http.ErrServerClosed {
		log.Fatal("Cannot start listener")
	}
	<-done
}

func (g *gateway) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	if r.Method != "POST" || r.URL.RequestURI() != "/mcp" {
		http.NotFound(w, r)
		return
	}
	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 4<<20))
	if err != nil {
		w.WriteHeader(413)
		return
	}
	if !g.auth.accept(r.Header.Get("X-Kozar-Signature"), body, time.Now().Unix()) {
		w.WriteHeader(401)
		return
	}
	var input envelope
	if json.Unmarshal(body, &input) != nil || input.User == "" || len(input.Message) == 0 || len(input.Message) > 1<<20 {
		w.WriteHeader(400)
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 105*time.Second)
	defer cancel()
	op := &operation{gateway: g, envelope: input}
	// Isolate the SDK's transport from private headers. The outer response keeps
	// activity records separate from the public MCP result, even for notifications.
	inner, _ := http.NewRequestWithContext(ctx, "POST", "http://localhost/mcp", bytes.NewReader(input.Message))
	inner.Header.Set("Accept", input.Accept)
	inner.Header.Set("Content-Type", input.ContentType)
	if input.Version != "" {
		inner.Header.Set("MCP-Protocol-Version", input.Version)
	}
	rec := httptest.NewRecorder()
	server := op.server()
	mcp.NewStreamableHTTPHandler(func(*http.Request) *mcp.Server { return server }, &mcp.StreamableHTTPOptions{Stateless: true, JSONResponse: true, Logger: quiet}).ServeHTTP(rec, inner)
	w.Header().Set("Content-Type", "application/json")
	op.mu.Lock()
	defer op.mu.Unlock()
	_ = json.NewEncoder(w).Encode(object{"status": rec.Code, "body": rec.Body.String(), "events": op.events})
}
