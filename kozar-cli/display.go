package main

import (
	"encoding/json"
	"fmt"
	"io"
	"strings"
	"text/tabwriter"
	"unicode"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

type humanWriter struct{ io.Writer }

func plural(n int, word string) string {
	if n == 1 {
		return word
	}
	return word + "s"
}

func clean(text string) string {
	return strings.Map(func(r rune) rune {
		if unicode.IsControl(r) {
			return ' '
		}
		return r
	}, text)
}

func table(w io.Writer, heading string, rows [][2]string, empty string) error {
	if len(rows) == 0 {
		_, err := fmt.Fprintln(w, empty)
		return err
	}
	tab := tabwriter.NewWriter(w, 0, 4, 3, ' ', 0)
	fmt.Fprintln(tab, heading)
	for _, r := range rows {
		fmt.Fprintf(tab, "%s\t%s\n", clean(r[0]), clean(r[1]))
	}
	return tab.Flush()
}

func display(w io.Writer, v any) error {
	var rows [][2]string
	switch value := v.(type) {
	case []map[string]string:
		for _, s := range value {
			rows = append(rows, [2]string{s["name"], s["transport"]})
		}
		return table(w, "SERVER\tTRANSPORT", rows, "No saved MCP servers yet.\nAdd one with kozar mcp add <name> <url> or see kozar mcp --help.")
	case object:
		if value["action"] == "add" {
			_, err := fmt.Fprintf(w, "Added %s. Run kozar mcp test %s to check the connection.\n", value["name"], value["name"])
			return err
		}
		if value["action"] == "remove" {
			_, err := fmt.Fprintf(w, "Removed %s from saved servers.\n", value["name"])
			return err
		}
	case *mcp.Implementation:
		if value == nil {
			return fmt.Errorf("server provided no identity")
		}
		_, err := fmt.Fprintf(w, "Connected to %s %s.\n", clean(value.Name), clean(value.Version))
		return err
	case []*mcp.Tool:
		for _, t := range value {
			rows = append(rows, [2]string{t.Name, t.Description})
		}
		return table(w, "TOOL\tDESCRIPTION", rows, "No tools found. Check the selected server or try a different search.")
	case *mcp.Tool:
		fmt.Fprintln(w, clean(value.Name), clean(value.Description))
		fmt.Fprintln(w, "Input schema")
		if err := output(w, value.InputSchema); err != nil {
			return err
		}
		if value.OutputSchema != nil {
			fmt.Fprintln(w, "Output schema")
			return output(w, value.OutputSchema)
		}
		return nil
	case json.RawMessage:
		var page struct {
			Servers           []struct{ Name, Slug string }
			Tools             []struct{ Name, Description string }
			NextOffset        *int
			FailedConnections []string
		}
		if json.Unmarshal(value, &page) == nil && (page.Servers != nil || page.Tools != nil) {
			heading, empty := "TOOL\tDESCRIPTION", "No matching tools. Try a different query or check kozar mcp servers."
			if page.Servers != nil {
				heading, empty = "SERVER\tSLUG", "No gateway servers available. Check Connections and your token permissions in Agents."
				for _, s := range page.Servers {
					rows = append(rows, [2]string{s.Name, s.Slug})
				}
			}
			for _, t := range page.Tools {
				rows = append(rows, [2]string{t.Name, t.Description})
			}
			if err := table(w, heading, rows, empty); err != nil {
				return err
			}
			if len(page.FailedConnections) > 0 {
				fmt.Fprintln(w, "Unavailable servers:", clean(strings.Join(page.FailedConnections, ", ")))
			}
			if page.NextOffset != nil {
				fmt.Fprintf(w, "More results available. Repeat with --offset %d.\n", *page.NextOffset)
			}
			return nil
		}
	case *mcp.CallToolResult:
		if len(value.Content) == 0 && value.StructuredContent == nil && !value.IsError {
			_, err := fmt.Fprintln(w, "Tool completed without returning content.")
			return err
		}
		if len(value.Content) == 1 && value.StructuredContent == nil {
			if t, ok := value.Content[0].(*mcp.TextContent); ok {
				_, err := fmt.Fprintln(w, strings.ReplaceAll(t.Text, "\x1b", ""))
				return err
			}
		}
	}
	return output(w, v)
}
