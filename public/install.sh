#!/bin/sh
set -eu

install_kozar() {
  version=0.2.0
  case "$(uname -s)" in
    Darwin) os=darwin ;;
    Linux) os=linux ;;
    *) echo "Kozar supports macOS and Linux with this installer." >&2; exit 1 ;;
  esac
  case "$(uname -m)" in
    arm64|aarch64) arch=arm64 ;;
    x86_64|amd64) arch=amd64 ;;
    *) echo "Kozar requires an ARM64 or x86-64 processor." >&2; exit 1 ;;
  esac
  case "${os}_${arch}" in
    darwin_amd64) digest=bbc2222ce48541f8a5ba5595124c725f20437a16e831ed658b45e5eca360603a ;;
    darwin_arm64) digest=11c29ac6e564081df23b4fb624bc1c2cd84bb68bae33190ea8442b02d86f54f9 ;;
    linux_amd64) digest=73c22c59d1ed16838e774cd315f8be9aa31807d385d68d4fadfeb377b9d4fbc2 ;;
    linux_arm64) digest=54280da47c70f3dc2535d0d88262af0b67cac9131707d5e4d020ffa52348cf29 ;;
  esac

  tmp=$(mktemp -d)
  trap 'rm -rf "$tmp"' EXIT
  archive="kozar_${version}_${os}_${arch}.tar.gz"
  curl --proto '=https' -fsSL "https://github.com/razeevascx/kozar/releases/download/kozar-cli-v$version/$archive" -o "$tmp/$archive"
  (
    cd "$tmp"
    if command -v sha256sum >/dev/null 2>&1; then
      printf '%s  %s\n' "$digest" "$archive" | sha256sum -c -
    else
      printf '%s  %s\n' "$digest" "$archive" | shasum -a 256 -c -
    fi
    tar -xzf "$archive" kozar
  )
  bin="$HOME/.local/bin"
  mkdir -p "$bin"
  install -m 755 "$tmp/kozar" "$bin/kozar"
  echo "Installed Kozar $version in $bin"
  case ":$PATH:" in
    *":$bin:"*) ;;
    *) echo 'Add this line to your shell profile and run it in this terminal:'
       echo 'export PATH="$HOME/.local/bin:$PATH"' ;;
  esac
}

install_kozar
