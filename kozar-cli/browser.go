package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"regexp"
	"runtime"
	"time"
)

var errLoginExpired = errors.New("the code expired. Rerun the login command for a new code")

func launchBrowser(link string) error {
	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "darwin":
		cmd = exec.Command("open", link)
	case "windows":
		cmd = exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", link)
	default:
		cmd = exec.Command("xdg-open", link)
	}
	return cmd.Run()
}

type loginRequest struct {
	Ticket string `json:"ticket"`
	Secret string `json:"secret"`
}

type loginResponse struct {
	loginRequest
	Code  string `json:"code"`
	Token string `json:"token"`
}

func loginPost(ctx context.Context, endpoint string, payload loginRequest) (loginResponse, error) {
	var data loginResponse
	body, err := json.Marshal(payload)
	if err != nil {
		return data, err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(body))
	if err != nil {
		return data, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Kozar-Code-Format", "3-3")
	client := http.Client{Timeout: 20 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	res, err := client.Do(req)
	if err != nil {
		if ctx.Err() != nil {
			return data, ctx.Err()
		}
		return data, errors.New("cannot reach Kozar. Check your connection and try again")
	}
	defer res.Body.Close()
	switch res.StatusCode {
	case http.StatusAccepted:
		return data, nil
	case http.StatusForbidden:
		return data, errors.New("sign-in declined. No new login was saved. Rerun the login command to try again")
	case http.StatusGone:
		return data, errLoginExpired
	case http.StatusNotFound:
		return data, errors.New("this gateway does not support browser login yet")
	case http.StatusOK:
		const maxLoginBytes = 16 << 10
		raw, readErr := io.ReadAll(io.LimitReader(res.Body, maxLoginBytes+1))
		if readErr == nil && len(raw) <= maxLoginBytes && json.Unmarshal(raw, &data) == nil {
			return data, nil
		}
	}
	return data, fmt.Errorf("could not complete browser sign-in (HTTP %d). Run kozar auth login again", res.StatusCode)
}

func browserLogin(ctx context.Context, u *url.URL, launch func(string) error, progress io.Writer, interval time.Duration) (string, error) {
	ctx, cancel := context.WithTimeout(ctx, 5*time.Minute)
	defer cancel()
	origin := u.Scheme + "://" + u.Host
	start, err := loginPost(ctx, origin+"/mcp/cli/start", loginRequest{})
	if err != nil {
		return "", err
	}
	if !regexp.MustCompile("^([A-F0-9]{3}-[A-F0-9]{3}|[A-F0-9]{4}-[A-F0-9]{4})$").MatchString(start.Code) || start.Secret == "" || start.Ticket == "" {
		return "", errors.New("invalid login response from Kozar")
	}
	link := origin + "/cli/login?ticket=" + url.QueryEscape(start.Ticket)
	fmt.Fprintf(progress, "Sign in to %s\n\n  Verification code   %s\n\n", u.Host, start.Code)
	var opened chan error
	if launch == nil {
		fmt.Fprintf(progress, "Open this link in your browser:\n%s\n\n", link)
	} else {
		fmt.Fprintln(progress, "Opening your browser…")
		opened = make(chan error, 1)
		go func() { opened <- launch(link) }()
	}
	fmt.Fprintln(progress, "Choose Approve only if the browser shows the same code.")
	fmt.Fprintln(progress, "Waiting for approval… The code expires in 5 minutes. Ctrl+C cancels.")
	ticker := time.NewTicker(interval)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return "", ctx.Err()
		case err := <-opened:
			if err != nil {
				fmt.Fprintf(progress, "\nCouldn’t open your browser. Open this link manually:\n%s\n", link)
			} else {
				fmt.Fprintln(progress, "No browser window? Cancel and rerun with --no-browser to print the link.")
			}
		case <-ticker.C:
			result, err := loginPost(ctx, origin+"/mcp/cli/exchange", start.loginRequest)
			if err != nil {
				return "", err
			}
			if result.Token != "" {
				return result.Token, nil
			}
		}
	}
}

func signIn(ctx context.Context, u *url.URL, manual bool) (string, error) {
	launch := launchBrowser
	if manual {
		launch = nil
	}
	token, err := browserLogin(ctx, u, launch, os.Stderr, 3*time.Second)
	if errors.Is(err, context.DeadlineExceeded) {
		return "", errLoginExpired
	}
	if errors.Is(err, context.Canceled) {
		return "", errors.New("sign-in canceled. No new login was saved")
	}
	return token, err
}
