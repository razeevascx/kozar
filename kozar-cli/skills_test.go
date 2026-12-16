package main

import (
	"io"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestServeShortcut(t *testing.T) {
	t.Setenv("npm_lifecycle_event", "")
	for _, option := range []string{"-h", "--help"} {
		checkCLI(t, "kozar serve web", "serve", option)
		checkCLI(t, "kozar serve remote", "serve", option)
	}
	for _, args := range [][]string{{"serve", "demo"}, {"mcp", "serve", "demo"}, {"serve", "--server", "demo"}} {
		err := run(t.Context(), append(args, "--config", filepath.Join(t.TempDir(), "missing.json")), strings.NewReader(""), io.Discard)
		if err == nil || !strings.Contains(err.Error(), "unknown server") {
			t.Fatalf("%v: %v", args, err)
		}
	}
}

func TestServeSubcommands(t *testing.T) {
	for _, sub := range []string{"web", "remote"} {
		checkCLI(t, "Usage: kozar serve "+sub, "serve", sub, "--help")
	}
	if run(t.Context(), []string{"skill", "list"}, strings.NewReader(""), io.Discard) == nil {
		t.Fatal("singular skill still accepted")
	}
}
func TestBundledGuide(t *testing.T) {
	t.Chdir(t.TempDir())
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("USERPROFILE", home)
	checkCLI(t, "Installed kozar", "skills", "--local")

	checkCLI(t, "Installed kozar", "skills")
	for _, base := range []string{".", home} {
		data, err := os.ReadFile(filepath.Join(base, ".agents", "skills", "kozar", "SKILL.md"))
		if err != nil || string(data) != cliGuide {
			t.Fatal("missing or incorrect guide", err)
		}
	}
	if run(t.Context(), []string{"skills", "install"}, strings.NewReader(""), io.Discard) == nil {
		t.Fatal("overwrote installed guide")
	}
}
