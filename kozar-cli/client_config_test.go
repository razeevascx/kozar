package main

import (
	"encoding/json"
	"io"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
)

func isolatedClients(t *testing.T) string {
	t.Helper()
	home := t.TempDir()
	t.Chdir(home)
	for _, key := range []string{"HOME", "USERPROFILE", "APPDATA", "XDG_CONFIG_HOME"} {
		t.Setenv(key, home)
	}
	t.Setenv("CODEX_HOME", filepath.Join(home, ".codex"))
	t.Setenv("KOZAR_URL", "https://example.org/mcp")
	t.Setenv("KOZAR_TOKEN", "private-test-token")
	path, err := configPath()
	if err != nil || !strings.HasPrefix(path, home) {
		t.Fatal("expected isolated Kozar registry", err)
	}
	return path
}

func TestInitClientMerge(t *testing.T) {
	isolatedClients(t)
	for _, name := range clientNames {
		t.Run(name, func(t *testing.T) {
			path := filepath.Join(t.TempDir(), "client.json")
			raw := `{"other":9007199254740993,"mcpServers":{"files":{"command":"demo"}}}`
			if name == "vscode" {
				raw = strings.Replace(raw, "mcpServers", "servers", 1)
			}
			if name == "codex" {
				raw = "# existing comment\n[mcp_servers.files]\ncommand = 'demo'\n"
			}
			if err := os.WriteFile(path, []byte(raw), 0600); err != nil {
				t.Fatal(err)
			}
			args := []string{"init", name, "--config", path}
			checkCLI(t, "Would add", append(args, "--dry-run")...)
			if got, _ := os.ReadFile(path); string(got) != raw {
				t.Fatal("preview wrote to disk")
			}
			checkCLI(t, "Added Kozar", args...)
			first, err := os.ReadFile(path)
			if err != nil || strings.Contains(string(first), "private-test-token") {
				t.Fatal("unsafe output", err)
			}
			cfg, err := decodeClient(name, first)
			if err != nil || len(cfg.servers) != 2 || cfg.servers["files"] == nil {
				t.Fatal("expected both servers", err)
			}
			if name == "codex" && !strings.HasPrefix(string(first), raw) || name != "codex" && string(cfg.fields["other"]) != "9007199254740993" {
				t.Fatal("changed existing settings")
			}
			var entry map[string]string
			if err := json.Unmarshal(cfg.servers["kozar"], &entry); err != nil {
				t.Fatal(err)
			}
			key := "url"
			if name == "gemini" {
				key = "httpUrl"
			}
			if entry[key] != "https://example.org/mcp" {
				t.Fatal(entry)
			}
			checkCLI(t, "already configured", args...)
			if got, _ := os.ReadFile(path); string(got) != string(first) {
				t.Fatal("second run modified file")
			}
		})
	}
}

func TestInitRejectsConflictsAndInvalidJSON(t *testing.T) {
	isolatedClients(t)
	for _, raw := range []string{"null", "{", "", `{"mcpServers":[]}`, `{"mcpServers":{},"mcpServers":{}}`, `{"mcpServers":{"kozar":{"url":"https://other.example/mcp"}}}`} {
		path := filepath.Join(t.TempDir(), "client.json")
		if err := os.WriteFile(path, []byte(raw), 0600); err != nil {
			t.Fatal(err)
		}
		if err := run(t.Context(), []string{"init", "--config", path}, nil, io.Discard); err == nil {
			t.Fatal("accepted", raw)
		}
		if got, _ := os.ReadFile(path); string(got) != raw {
			t.Fatal("changed invalid file")
		}
	}
}

func TestInteractiveInitAndImport(t *testing.T) {
	dest := isolatedClients(t)
	for _, client := range clientNames[:len(clientNames)-1] {
		if err := run(t.Context(), []string{"init"}, strings.NewReader(client+"\n"), io.Discard); err != nil {
			t.Fatal(client, err)
		}
		path, err := clientPath(client)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := os.Stat(path); err != nil {
			t.Fatal(err)
		}
	}
	path, _ := clientPath("cursor")
	src := `{"mcpServers":{"files":{"command":"demo","args":["--read"]},"web":{"url":"https://example.com/mcp"},"secrets":{"command":"demo","env":{"KEY":"sensitive"}},"off":{"command":"demo","disabled":true},"kozar":{"url":"https://example.org/mcp"}}}`
	if err := os.WriteFile(path, []byte(src), 0600); err != nil {
		t.Fatal(err)
	}
	checkCLI(t, "Would import files, web", "import", "cursor", "--dry-run")
	if _, err := os.Stat(dest); !os.IsNotExist(err) {
		t.Fatal("preview created registry")
	}
	checkCLI(t, "Imported files", "import", "cursor", "--local", "--server", "files")
	reg, err := loadRegistry(dest)
	if err != nil || len(reg) != 1 || strings.Join(reg["files"].Command, " ") != "demo --read" {
		t.Fatal("unexpected import", err)
	}
	var out strings.Builder
	if err := run(t.Context(), []string{"import", "--json"}, strings.NewReader("cursor\n"), &out); err == nil {
		t.Fatal("expected noninteractive JSON")
	}
	if err := run(t.Context(), []string{"import", "--local"}, strings.NewReader("cursor\n"), &out); err != nil {
		t.Fatal(err)
	}
	if strings.Contains(out.String(), "sensitive") || !strings.Contains(out.String(), "already saved") {
		t.Fatal("unsafe or incomplete report")
	}
	reg, err = loadRegistry(dest)
	if err != nil || len(reg) != 2 || reg["web"].URL != "https://example.com/mcp" {
		t.Fatal("unexpected registry", err)
	}
	if got, _ := os.ReadFile(path); string(got) != src {
		t.Fatal("modified import source")
	}
}

func TestImportCodex(t *testing.T) {
	dest := isolatedClients(t)
	path := filepath.Join(t.TempDir(), "config.toml")
	if err := os.WriteFile(path, []byte("[mcp_servers.demo]\nurl='https://example.com/mcp'\nbearer_token_env_var='DEMO_TOKEN'\n"), 0600); err != nil {
		t.Fatal(err)
	}
	checkCLI(t, "demo", "import", "--local", "--config", path, "--json")
	reg, err := loadRegistry(dest)
	if err != nil || reg["demo"].TokenEnv != "DEMO_TOKEN" {
		t.Fatal("missing token variable")
	}
}

func TestNumericClientCommands(t *testing.T) {
	dest := isolatedClients(t)
	for i, client := range []string{"cursor", "claude", "vscode", "gemini", "codex"} {
		n := strconv.Itoa(i + 1)
		path, err := clientPath(client)
		if err != nil {
			t.Fatal(err)
		}
		checkCLI(t, "Nothing to import", "import", n)
		checkCLI(t, "Added Kozar", "init", n)
		if _, err := os.Stat(path); err != nil {
			t.Fatal(client, err)
		}
		checkCLI(t, "Skipped kozar", "import", n)
	}
	if _, err := os.Stat(dest); !os.IsNotExist(err) {
		t.Fatal("empty import wrote to registry")
	}
	if err := run(t.Context(), []string{"import", "6"}, nil, io.Discard); err == nil || !strings.Contains(err.Error(), "1 to 5") {
		t.Fatal(err)
	}
}

func TestMissingClientMenu(t *testing.T) {
	isolatedClients(t)
	var out strings.Builder
	if err := run(t.Context(), []string{"import"}, strings.NewReader("1\n"), &out); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(out.String(), "no config found") || !strings.Contains(out.String(), "--config .cursor/mcp.json") {
		t.Fatal(out.String())
	}
}
