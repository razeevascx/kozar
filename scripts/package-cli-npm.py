"""Pack the six checksummed CLI release archives into one offline npm package."""

import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import tarfile
import tempfile
import zipfile

CLI = Path(__file__).resolve().parents[1] / "kozar-cli"
VERSION = (CLI / "VERSION").read_text().strip()
OUTPUT = CLI / "bin"
PLATFORMS = {"darwin": "darwin", "linux": "linux", "win32": "windows"}
ARCHES = {"x64": "amd64", "arm64": "arm64"}


def unpack(assets, package):
    checksums = {}
    for line in (assets / "SHA256SUMS").read_text().splitlines():
        digest, name = line.split()
        checksums[Path(name).name] = digest
    for platform, os_name in PLATFORMS.items():
        for arch, go_arch in ARCHES.items():
            windows = platform == "win32"
            suffix = "zip" if windows else "tar.gz"
            filename = f"kozar_{VERSION}_{os_name}_{go_arch}.{suffix}"
            archive = assets / filename
            if hashlib.sha256(archive.read_bytes()).hexdigest() != checksums.get(filename):
                raise SystemExit(f"Missing or mismatched SHA-256 for {filename}")
            target = package / "native" / f"{platform}-{arch}"
            target.mkdir(parents=True)
            binary = target / ("kozar.exe" if windows else "kozar")
            if windows:
                with zipfile.ZipFile(archive) as bundle:
                    binary.write_bytes(bundle.read(binary.name))
            else:
                with tarfile.open(archive) as bundle:
                    binary.write_bytes(bundle.extractfile(binary.name).read())
            binary.chmod(0o755)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("assets", type=Path, nargs="?", default=OUTPUT / "npm-assets" / VERSION)
    args = parser.parse_args()
    manifest = {
        "name": "@razeev.ascx/kozar",
        "version": VERSION,
        "description": "Kozar CLI for MCP server connections, tool calls and stdio bridging",
        "bin": {"kozar": "kozar.mjs"},
        "engines": {"node": ">=20"},
        "os": list(PLATFORMS),
        "cpu": list(ARCHES),
        "homepage": "https://kozar.razeev.com/doc/cli",
        "repository": {
            "type": "git",
            "url": "git+https://github.com/razeevascx/kozar.git",
            "directory": "kozar-cli",
        },
    }
    OUTPUT.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        package = Path(tmp)
        unpack(args.assets, package)
        for name in ("README.md", "kozar.mjs"):
            shutil.copy(CLI / "npm" / name, package)
        (package / "package.json").write_text(json.dumps(manifest, indent=2) + "\n")
        subprocess.run(
            ["npm", "pack", "--offline", "--ignore-scripts", "--pack-destination", OUTPUT],
            cwd=package, check=True,
        )
    print(OUTPUT / f"razeev.ascx-kozar-{VERSION}.tgz")


if __name__ == "__main__":
    main()
