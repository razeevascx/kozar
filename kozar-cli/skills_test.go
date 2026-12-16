package main

import (
	"io"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestLocalSkills(t *testing.T) {
	t.Chdir(t.TempDir())
	t.Setenv("HOME", t.TempDir())
	t.Setenv("USERPROFILE", os.Getenv("HOME"))
	checkCLI(t, "No skills installed", "skill", "--local")
	checkCLI(t, "Created review", "skill", "create", "review", "--local")
	checkCLI(t, "review", "skill", "search", "Review", "--local")
	checkCLI(t, "Write your instructions", "skill", "show", "review", "--local")
	checkCLI(t, "SKILL.md", "skill", "path", "review", "--local")
	checkCLI(t, "review", "skill", "list", "--json", "--local")
	checkCLI(t, "No skills installed", "skill", "list")
	dir := filepath.Join(".agents", "skills", "review")
	checkCLI(t, "Installed review", "skill", "add", dir)
	checkCLI(t, "review", "skill", "list")
	for _, args := range [][]string{{"create", "../unsafe"}, {"add", dir}, {"remove", ".."}, {"show", "../review"}, {"create", "review"}} {
		if err := run(t.Context(), append([]string{"skill", "--local"}, args...), strings.NewReader(""), io.Discard); err == nil {
			t.Fatalf("accepted %v", args)
		}
	}
	keep := filepath.Join(dir, "keep.txt")
	if err := os.WriteFile(keep, []byte("keep"), 0600); err != nil {
		t.Fatal(err)
	}
	checkCLI(t, "Removed review", "skill", "remove", "review", "--local")
	if _, err := os.Stat(keep); err != nil {
		t.Fatal(err)
	}
	checkCLI(t, "No skills installed", "skill", "list", "--local")
}

func TestServeShortcut(t *testing.T) {
	checkCLI(t, "kozar serve [NAME]", "serve", "--help")
	for _, args := range [][]string{{"serve", "demo"}, {"mcp", "serve", "demo"}, {"serve", "--server", "demo"}} {
		err := run(t.Context(), append(args, "--config", filepath.Join(t.TempDir(), "missing.json")), strings.NewReader(""), io.Discard)
		if err == nil || !strings.Contains(err.Error(), "unknown server") {
			t.Fatalf("%v: %v", args, err)
		}
	}
}
