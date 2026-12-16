package main

import (
	"fmt"
	"maps"
	"slices"
	"strings"
)

const completionHelp = `Press Tab to complete Kozar commands and options.

Run the line for your shell to enable completion in this terminal.

  Zsh    source <(kozar completion zsh)
  Bash   eval "$(kozar completion bash)"

For future terminals, add the same line to ~/.zshrc or ~/.bashrc.
Try typing kozar mcp li and pressing Tab.
`

// Emit static scripts so pressing Tab never starts Kozar or accesses the gateway.
func completionScript(shell string) string {
	var b strings.Builder
	if shell == "zsh" {
		b.WriteString(`#compdef kozar
if ! (( $+functions[compdef] )); then
  autoload -Uz compinit
  compinit -D
fi
_kozar() {
  local -a args
  args=("${(@)words[2,CURRENT-1]}")
  local cur="$PREFIX"
`)
	} else {
		b.WriteString(`_kozar() {
  local -a args
  args=("${COMP_WORDS[@]:1:COMP_CWORD-1}")
  local cur="${COMP_WORDS[COMP_CWORD]}"
  COMPREPLY=()
`)
	}
	b.WriteString(`  local key="" arg skip=0 choices="" opts="-h --help"
  for arg in "${args[@]}"; do
    if [[ $skip == 1 ]]; then skip=0; continue; fi
    case "$arg" in
      --) return ;;
      --config|--server|--url|--env|--token-env|--timeout|--include|--offset) skip=1 ;;
      -*) ;;
      *) key="${key:+$key }$arg" ;;
    esac
  done
  [[ $skip == 0 ]] || return
  case "$key" in
`)
	for _, group := range slices.Sorted(maps.Keys(commandChoices)) {
		fmt.Fprintf(&b, "    '%s') choices='%s' ;;\n", group, strings.Join(commandChoices[group], " "))
	}
	b.WriteString(`  esac
  case "$key" in
    init|init\ *) opts="$opts --config --dry-run --json" ;;
    import|import\ *) opts="$opts --config --server --local --dry-run --json" ;;
    'auth login') opts="$opts --no-browser --json --timeout" ;;
    auth*|skills*|version) opts="$opts --json" ;;
    'serve web') opts="$opts --config --no-browser" ;;
    'serve remote'|completion*) ;;
    *) opts="$opts --config --timeout --json" ;;
  esac
  case "$key" in
    skills*|'mcp list'|list) opts="$opts --local" ;;
    serve|'mcp serve') opts="$opts --include --server --url --token-env --env" ;;
    tools*|schema|call|search) opts="$opts --server --url --token-env --env" ;;
    'mcp sync tools'|'sync tools') opts="$opts --server" ;;
    'mcp add'|add) opts="$opts --token-env --env" ;;
  esac
  case "$key" in
    'mcp servers'|servers|'tools search'|search) opts="$opts --offset" ;;
  esac
  [[ "$cur" == -* ]] && choices="$opts"
`)
	if shell == "zsh" {
		b.WriteString(`  [[ -n "$choices" ]] && compadd -- ${=choices}
}
compdef _kozar kozar
`)
	} else {
		b.WriteString(`  COMPREPLY=( $(compgen -W "$choices" -- "$cur") )
}
complete -F _kozar kozar
`)
	}
	return b.String()
}
