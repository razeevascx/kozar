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

func launchBrowser(link string) {
	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "darwin":
		cmd = exec.Command("open", link)
	case "windows":
		cmd = exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", link)
	default:
		cmd = exec.Command("xdg-open", link)
	}
	if cmd.Start() == nil {
		go func() { _ = cmd.Wait() }()
	}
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
		return data, errors.New("sign-in declined")
	case http.StatusGone:
		return data, errors.New("sign-in expired. Run kozar auth login again")
	case http.StatusNotFound:
		return data, errors.New("this gateway does not support browser login yet")
	case http.StatusOK:
		if json.NewDecoder(io.LimitReader(res.Body, 16384)).Decode(&data) == nil {
			return data, nil
		}
	}
	return data, fmt.Errorf("could not complete browser sign-in (HTTP %d). Run kozar auth login again", res.StatusCode)
}

func browserLogin(ctx context.Context, u *url.URL, launch func(string), progress io.Writer, interval time.Duration) (string, error) {
	ctx, cancel := context.WithTimeout(ctx, 5*time.Minute)
	defer cancel()
	origin := u.Scheme + "://" + u.Host
	start, err := loginPost(ctx, origin+"/mcp/cli/start", loginRequest{})
	if err != nil {
		return "", err
	}
	if !regexp.MustCompile("^[A-F0-9]{4}-[A-F0-9]{4}$").MatchString(start.Code) || start.Secret == "" || start.Ticket == "" {
		return "", errors.New("invalid login response from Kozar")
	}
	link := origin + "/cli/login?ticket=" + url.QueryEscape(start.Ticket)
	fmt.Fprintf(progress, "Match this code in your browser: %s\n\nIf your browser doesn’t open, visit\n%s\n\nWaiting for approval… Press Ctrl+C to cancel.\n", start.Code, link)
	launch(link)
	for {
		select {
		case <-ctx.Done():
			return "", ctx.Err()
		case <-time.After(interval):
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

func signIn(ctx context.Context, u *url.URL) (string, error) {
	token, err := browserLogin(ctx, u, launchBrowser, os.Stderr, 3*time.Second)
	if errors.Is(err, context.DeadlineExceeded) {
		return "", errors.New("sign-in expired. Run kozar auth login again")
	}
	if errors.Is(err, context.Canceled) {
		return "", errors.New("sign-in canceled")
	}
	return token, err
}
