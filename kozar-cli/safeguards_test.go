package main

import (
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

func TestToolTextPreservesLayoutWithoutTerminalControls(t *testing.T) {
	var out strings.Builder
	result := &mcp.CallToolResult{Content: []mcp.Content{&mcp.TextContent{Text: "first\r\n\tsecond\x1b\b\r\x07\u009b\u202e"}}}
	if err := display(&out, result); err != nil {
		t.Fatal(err)
	}
	if strings.TrimSpace(out.String()) != "first\n\tsecond" {
		t.Fatalf("unexpected text %q", out.String())
	}
}

func TestLoginRequiresOneBoundedResponse(t *testing.T) {
	for _, body := range []string{`{"token":"private"}{}`, `{"token":"private"}` + strings.Repeat(" ", 16<<10)} {
		ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { io.WriteString(w, body) }))
		data, err := loginPost(t.Context(), ts.URL, loginRequest{})
		ts.Close()
		if err == nil || data.Token != "" || strings.Contains(err.Error(), "private") {
			t.Fatal("invalid login response accepted or exposed")
		}
	}
}

func TestArgumentLimitAndJSONValues(t *testing.T) {
	raw := `{"id":12345678901234567890}`
	args, err := arguments("-", strings.NewReader(raw))
	if err != nil || string(args["id"]) != "12345678901234567890" {
		t.Fatal("lost numeric precision")
	}
	raw += strings.Repeat(" ", (1<<20)-len(raw))
	for _, input := range []string{raw, "-"} {
		if _, err := arguments(input, strings.NewReader(raw)); err != nil {
			t.Fatal(err)
		}
	}
	raw += " "
	for _, input := range []string{raw, "-"} {
		if _, err := arguments(input, strings.NewReader(raw)); err == nil {
			t.Fatal("accepted oversized input")
		}
	}
}

func TestReservedGatewayEnvironmentRejectedBeforeSave(t *testing.T) {
	reg := registry{}
	err := manageTargets("", reg, "add", []string{"demo", "https://example.org/mcp"}, target{TokenEnv: "kozar_token"}, io.Discard)
	if err == nil || len(reg) != 0 {
		t.Fatal("gateway token variable accepted for saved server")
	}
}
