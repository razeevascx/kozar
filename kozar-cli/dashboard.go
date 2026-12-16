package main

import (
	"context"
	"crypto/rand"
	_ "embed"
	"errors"
	"flag"
	"fmt"
	"html/template"
	"io"
	"net"
	"net/http"
	"net/url"
	"time"
)

func runDashboard(ctx context.Context, args []string, flags *flag.FlagSet, command []string, path string, manual bool, out io.Writer, open func(string) error) error {
	web := args[0] == "web"
	invalid := len(args) != 1 || len(command) > 0
	flags.Visit(func(f *flag.Flag) {
		if !web || (f.Name != "config" && f.Name != "no-browser") {
			invalid = true
		}
	})
	if invalid {
		return errors.New("usage: kozar serve web [--config PATH] [--no-browser] or kozar serve remote")
	}
	if !web {
		endpoint := gatewayURL()
		if err := validateTarget(target{URL: endpoint}); err != nil {
			return err
		}
		u, _ := url.Parse(endpoint)
		link := u.ResolveReference(&url.URL{Path: "/dashboard/connections"}).String()
		fmt.Fprintln(out, link)
		return open(link)
	}
	if path == "" {
		var err error
		path, err = configPath()
		if err != nil {
			return err
		}
	}
	listener, err := net.Listen("tcp4", "127.0.0.1:0")
	if err != nil {
		return err
	}
	host := listener.Addr().String()
	route := "/" + rand.Text()
	link := "http://" + host + route
	server := &http.Server{Handler: dashboardHandler(host, route, path, remoteServers), ReadHeaderTimeout: 5 * time.Second, WriteTimeout: 15 * time.Second, MaxHeaderBytes: 32 << 10, IdleTimeout: 30 * time.Second, BaseContext: func(net.Listener) context.Context { return ctx }}
	stop := context.AfterFunc(ctx, func() { server.Close() })
	defer stop()
	fmt.Fprintf(out, "Open %s\nPress Ctrl+C to stop.\n", link)
	done := make(chan error, 1)
	go func() { done <- server.Serve(listener) }()
	if !manual && open(link) != nil {
		fmt.Fprintln(out, "Open the link above in your browser.")
	}
	err = <-done
	if errors.Is(err, http.ErrServerClosed) {
		return nil
	}
	return err
}

type dashboardData struct {
	Icon                        string
	Nonce                       string
	Local                       []serverSummary
	Remote                      []remoteServer
	LocalMessage, RemoteMessage string
}

func dashboardHandler(host, route, path string, discover func(context.Context, time.Duration) ([]remoteServer, error)) http.Handler {
	dashboardPage := template.Must(template.New("servers").Parse(dashboardHTML))
	iconPath := route + "/kozar.png"
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != host || (r.URL.Path != route && r.URL.Path != iconPath) || r.Method != "GET" || r.Header.Get("Sec-Fetch-Site") == "cross-site" {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Cross-Origin-Resource-Policy", "same-origin")
		w.Header().Set("Cache-Control", "no-store")
		if r.URL.Path == iconPath {
			w.Header().Set("Content-Type", "image/png")
			_, _ = w.Write(dashboardIcon)
			return
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Referrer-Policy", "no-referrer")
		nonce := rand.Text()
		w.Header().Set("Content-Security-Policy", "default-src 'none'; img-src 'self'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
		data := dashboardData{Icon: iconPath, Nonce: nonce, LocalMessage: "No saved servers.", RemoteMessage: "No remote servers connected."}
		reg, err := loadRegistry(path)
		if err != nil {
			data.LocalMessage = "Could not read saved servers. Check your configuration."
		} else {
			data.Local = reg.summary()
		}
		data.Remote, err = discover(r.Context(), 6*time.Second)
		if errors.Is(err, errSignedOut) {
			data.RemoteMessage = "Run kozar auth login and refresh this page."
		} else if err != nil {
			data.RemoteMessage = "Remote servers unavailable. Refresh to retry."
		}
		_ = dashboardPage.Execute(w, data)
	})
}

//go:embed kozar.png
var dashboardIcon []byte

//go:embed dashboard.html
var dashboardHTML string
