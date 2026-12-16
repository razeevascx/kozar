package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
)

type target struct {
	URL      string   `json:"url,omitempty"`
	Command  []string `json:"command,omitempty"`
	TokenEnv string   `json:"tokenEnv,omitempty"`
	Env      []string `json:"env,omitempty"`
}
type registry map[string]target

var namePattern = regexp.MustCompile(`^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$`)
var variablePattern = regexp.MustCompile(`^[a-zA-Z_][a-zA-Z0-9_]*$`)

func validateTarget(t target) error {
	if (t.URL == "") == (len(t.Command) == 0) {
		return errors.New("choose one HTTP URL or stdio command")
	}
	for _, name := range t.Env {
		if !variablePattern.MatchString(name) || strings.EqualFold(name, "KOZAR_TOKEN") || strings.EqualFold(name, "KOZAR_MCP_SECRET") {
			return errors.New("invalid or reserved child environment variable")
		}
	}
	if len(t.Command) > 0 {
		if t.Command[0] == "" || t.TokenEnv != "" {
			return errors.New("stdio requires an executable and uses --env instead of --token-env")
		}
		return nil
	}
	if len(t.Env) > 0 {
		return errors.New("--env is only available for stdio")
	}
	if t.TokenEnv != "" && (!variablePattern.MatchString(t.TokenEnv) || strings.EqualFold(t.TokenEnv, "KOZAR_MCP_SECRET")) {
		return errors.New("invalid token environment variable")
	}
	u, err := url.Parse(t.URL)
	if err != nil || u.Hostname() == "" || u.User != nil || strings.Contains(t.URL, "#") {
		return errors.New("enter a full MCP URL without embedded credentials or a # fragment")
	}
	loopback := isLoopback(u)
	if u.Scheme != "https" && !(u.Scheme == "http" && loopback) {
		return errors.New("use HTTPS for remote servers. HTTP is allowed only on localhost or a loopback address")
	}
	return nil
}

func configPath() (string, error) {
	root, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(root, "kozar", "servers.json"), nil
}

func loadRegistry(path string) (registry, error) {
	raw, err := os.ReadFile(path)
	if errors.Is(err, os.ErrNotExist) {
		return registry{}, nil
	}
	if err != nil {
		return nil, err
	}
	var data registry
	if json.Unmarshal(raw, &data) != nil || data == nil {
		return nil, errors.New("invalid server configuration. Check that servers.json contains a JSON object")
	}
	return data, nil
}

func saveRegistry(path string, data registry) error {
	return writePrivateFile(path, func(file *os.File) error {
		enc := json.NewEncoder(file)
		enc.SetIndent("", "  ")
		return enc.Encode(data)
	})
}

func writePrivateFile(path string, write func(*os.File) error) error {
	dir := filepath.Dir(path)
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	file, err := os.CreateTemp(dir, ".servers-*")
	if err != nil {
		return err
	}
	defer os.Remove(file.Name())
	err = write(file)
	closeErr := file.Close()
	if err != nil {
		return err
	}
	if closeErr != nil {
		return closeErr
	}
	return os.Rename(file.Name(), path)
}

// Only public connection metadata belongs in lists, sync and the dashboard.
type serverSummary struct {
	Name             string    `json:"name"`
	Transport        string    `json:"transport"`
	Tools            *[]string `json:"tools,omitempty"`
	ClientTools      bool      `json:"clientTools,omitempty"`
	ToolsUnavailable bool      `json:"toolsUnavailable,omitempty"`
	DisplayName      string    `json:"displayName,omitempty"`
}

func (reg registry) summary() []serverSummary {
	names := make([]string, 0, len(reg))
	for name := range reg {
		names = append(names, name)
	}
	slices.Sort(names)
	result := make([]serverSummary, 0, len(names))
	for _, name := range names {
		kind := "http"
		if len(reg[name].Command) > 0 {
			kind = "stdio"
		}
		result = append(result, serverSummary{Name: name, Transport: kind})
	}
	return result
}

func (reg registry) lookup(name string) (target, error) {
	t, ok := reg[name]
	if !ok {
		return target{}, fmt.Errorf("unknown server %q (see kozar mcp list)", name)
	}
	return t, nil
}

func isLoopback(u *url.URL) bool {
	return strings.EqualFold(u.Hostname(), "localhost") || net.ParseIP(u.Hostname()).IsLoopback()
}
