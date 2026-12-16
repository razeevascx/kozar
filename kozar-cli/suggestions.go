package main

import (
	"fmt"
	"slices"
	"strings"
)

var commandChoices = map[string][]string{
	"":     {"init", "import", "auth", "completion", "mcp", "serve", "skills", "tools", "version", "help", "list", "add", "remove", "test", "servers", "sync", "search", "schema", "call"},
	"init": clientNames, "import": clientNames,
	"completion": {"zsh", "bash"},
	"auth":       {"login", "logout", "status"},
	"mcp":        {"list", "add", "remove", "rm", "test", "serve", "sync", "servers"},
	"tools":      {"list", "search", "schema", "call"},
	"skills":     {"install", "add"},
	"sync":       {"once", "clear", "tools"},
	"mcp sync":   {"once", "clear", "tools"},
	"serve":      {"web", "remote"},
}

// Treat a swapped pair of adjacent letters as a single typo.
func typoDistance(a, b string) int {
	// Only the previous two rows are needed for adjacent transpositions.
	rows := make([]int, 3*(len(b)+1))
	first, second := len(b)+1, 2*(len(b)+1)
	older, prev, current := rows[:first], rows[first:second], rows[second:]
	for j := range prev {
		prev[j] = j
	}
	for i := 1; i <= len(a); i++ {
		current[0] = i
		for j := 1; j <= len(b); j++ {
			cost := 1
			if a[i-1] == b[j-1] {
				cost = 0
			}
			current[j] = min(prev[j]+1, current[j-1]+1, prev[j-1]+cost)
			if i > 1 && j > 1 && a[i-1] == b[j-2] && a[i-2] == b[j-1] {
				current[j] = min(current[j], older[j-2]+1)
			}
		}
		older, prev, current = prev, current, older
	}
	return prev[len(b)]
}

func closest(input string, choices []string) string {
	if len(input) < 2 || len(input) > 20 {
		return ""
	}
	input = strings.ToLower(input)
	best, score := "", 2
	if len(input) >= 5 {
		score = 3
	}
	for _, candidate := range choices {
		if len(input)-len(candidate) > score || len(candidate)-len(input) > score {
			continue
		}
		distance := typoDistance(input, candidate)
		if distance < score {
			best, score = candidate, distance
		} else if distance == score {
			best = ""
		}
	}
	return best
}

func commandError(parent, word string) error {
	prefix := strings.TrimSpace("kozar " + parent)
	if match := closest(word, commandChoices[parent]); match != "" {
		return fmt.Errorf("Unknown command. Did you mean %q?", prefix+" "+match)
	}
	if parent == "" {
		for _, group := range []string{"auth", "completion", "mcp", "serve", "tools", "skills"} {
			if slices.Contains(commandChoices[group], word) {
				return fmt.Errorf("Unknown command. Did you mean %q?", "kozar "+group+" "+word)
			}
		}
	}
	return fmt.Errorf("Unknown command. Run %q to see available commands.", prefix+" -h")
}

func validateCommands(words []string) error {
	parent := ""
	for _, word := range words {
		choices, ok := commandChoices[parent]
		if !ok || parent == "serve" || word == "help" {
			break
		}
		if !slices.Contains(choices, word) {
			return commandError(parent, word)
		}
		parent = strings.TrimSpace(parent + " " + word)
	}
	return nil
}
