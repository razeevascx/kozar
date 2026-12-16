package main

import (
	"os/exec"
	"strings"
	"testing"
)

func TestCompletionScripts(t *testing.T) {
	checkCLI(t, "Press Tab", "completion")
	for _, shell := range commandChoices["completion"] {
		t.Run(shell, func(t *testing.T) {
			checkCLI(t, "_kozar", "completion", shell)
			checkCLI(t, "Press Tab", "completion", shell, "-h")
			exe, err := exec.LookPath(shell)
			if err != nil {
				t.Skip("shell unavailable")
			}
			script := completionScript(shell)
			for group, commands := range commandChoices {
				if !strings.Contains(script, strings.Join(commands, " ")) {
					t.Fatalf("missing choices for %s", group)
				}
			}
			cmd := exec.Command(exe, "-n")
			cmd.Stdin = strings.NewReader(script)
			if result, err := cmd.CombinedOutput(); err != nil {
				t.Fatalf("%s: %v", result, err)
			}
		})
	}
}
