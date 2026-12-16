#!/usr/bin/env bash
set -euo pipefail

cd "$1"
sha256sum --check SHA256SUMS
identity="https://github.com/${GITHUB_WORKFLOW_REF}"
issuer="https://token.actions.githubusercontent.com"
work=$(mktemp -d)
trap 'rm -f "$work/binary"; rmdir "$work"' EXIT

sign() {
  cosign sign-blob --yes --bundle "$2.sigstore.json" "$1"
  cosign verify-blob --bundle "$2.sigstore.json" \
    --certificate-identity "$identity" --certificate-oidc-issuer "$issuer" "$1"
}

sign SHA256SUMS SHA256SUMS
for archive in *.tar.gz *.zip; do
  case "$archive" in
    *.tar.gz) tar -xOzf "$archive" > "$work/binary" ;;
    *.zip) unzip -p "$archive" > "$work/binary" ;;
  esac
  test -s "$work/binary"
  sign "$work/binary" "$archive.binary"
done
