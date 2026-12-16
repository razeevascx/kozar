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

func clean(text string) string { return terminalText(text, false) }

// Preserve line breaks in tool results, but never terminal controls or
// bidirectional overrides from an upstream server.
func terminalText(text string, multiline bool) string {
	if multiline {
		text = strings.ReplaceAll(text, "\r\n", "\n")
	}
	return strings.Map(func(r rune) rune {
		if multiline && (r == '\n' || r == '\t') {
			return r
		}
		if unicode.IsControl(r) || r >= 0x600 && unicode.Is(unicode.Bidi_Control, r) {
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

const serverHeading = "  NAME\tTRANSPORT"

func displayRemote(w io.Writer, servers []remoteServer, empty string) error {
	fmt.Fprintln(w, "Remote MCP")
	rows := make([][2]string, 0, len(servers))
	for _, server := range servers {
		rows = append(rows, [2]string{"  " + server.Name, "gateway"})
	}
	return table(w, serverHeading, rows, empty)
}

func display(w io.Writer, v any) error {
	var rows [][2]string
	switch value := v.(type) {
	case []serverSummary:
		fmt.Fprintln(w, "Local MCP")
		rows = make([][2]string, 0, len(value))
		for _, s := range value {
			rows = append(rows, [2]string{"  " + s.Name, s.Transport})
		}
		return table(w, serverHeading, rows, "  No saved MCP servers.")
	case object:
		if value["action"] == "add" {
			_, err := fmt.Fprintf(w, "Added %s to this device.\nTest the connection with kozar mcp test %s.\n", value["name"], value["name"])
			return err
		}
		if value["action"] == "remove" {
			_, err := fmt.Fprintf(w, "Removed %s from this device’s saved servers.\n", value["name"])
			return err
		}
	case *mcp.Implementation:
		if value == nil {
			return fmt.Errorf("server provided no identity")
		}
		_, err := fmt.Fprintf(w, "Connected to %s.\n", strings.TrimSpace(clean(value.Name+" "+value.Version)))
		return err
	case []*mcp.Tool:
		rows = make([][2]string, 0, len(value))
		for _, t := range value {
			rows = append(rows, [2]string{t.Name, t.Description})
		}
		return table(w, "TOOL\tDESCRIPTION", rows, "No tools found. Check the server connection or try a shorter search.")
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
			Servers           []remoteServer
			Tools             []struct{ Name, Description string }
			NextOffset        *int
			FailedConnections []string
		}
		if json.Unmarshal(value, &page) == nil && (page.Servers != nil || page.Tools != nil) {
			if page.Servers != nil {
				if err := displayRemote(w, page.Servers, "  No remote servers connected."); err != nil {
					return err
				}
			} else {
				for _, t := range page.Tools {
					rows = append(rows, [2]string{t.Name, t.Description})
				}
				if err := table(w, "TOOL\tDESCRIPTION", rows, "No matching tools. Try a different query or check kozar mcp servers."); err != nil {
					return err
				}
			}
			if len(page.FailedConnections) > 0 {
				fmt.Fprintln(w, "Unavailable servers:", clean(strings.Join(page.FailedConnections, ", ")))
			}
			if page.NextOffset != nil {
				fmt.Fprintf(w, "For the next page, rerun this command with --offset %d.\n", *page.NextOffset)
			}
			return nil
		}
	case *mcp.CallToolResult:
		if len(value.Content) == 0 && value.StructuredContent == nil && !value.IsError {
			_, err := fmt.Fprintln(w, "Tool finished with no output.")
			return err
		}
		if len(value.Content) == 1 && value.StructuredContent == nil {
			if t, ok := value.Content[0].(*mcp.TextContent); ok {
				_, err := fmt.Fprintln(w, terminalText(t.Text, true))
				return err
			}
		}
	}
	return output(w, v)
}
