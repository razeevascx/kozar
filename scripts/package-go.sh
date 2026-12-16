#!/usr/bin/env bash
set -euo pipefail
case "${1:-}" in
  cli) binary=kozar ;;
  mcp) binary=kozar-mcp ;;
  *) echo "Usage: scripts/package-go.sh cli|mcp OUTPUT_DIR" >&2; exit 1 ;;
esac
mkdir "$2"
out=$(cd "$2" && pwd)
work=$(mktemp -d)
trap 'rm -f "$work/$binary" "$work/$binary.exe"; rmdir "$work"' EXIT
cd "$(dirname "$0")/../kozar-$1"
version=$(cat VERSION)
for os in linux darwin windows; do
  for arch in amd64 arm64; do
    name="${binary}_${version}_${os}_${arch}"
    target="$binary"
    if [[ "$os" == windows ]]; then target+=".exe"; fi
    CGO_ENABLED=0 GOOS="$os" GOARCH="$arch" go build -trimpath -ldflags="-s -w" -o "$work/$target" .
    if [[ "$os" == windows ]]; then
      zip -jq "$out/$name.zip" "$work/$target"
    else
      tar -czf "$out/$name.tar.gz" -C "$work" "$target"
    fi
  done
done
cd "$out"
shasum -a 256 ./*.tar.gz ./*.zip > SHA256SUMS
