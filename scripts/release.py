"""Bump Kozar versions locally or compare them across a GitHub push."""

import argparse
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PROJECTS = ("cli", "mcp")


def parse(value):
    if not re.fullmatch(r"(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*)){2}", value):
        raise SystemExit(f"Expected MAJOR.MINOR.PATCH, got {value!r}")
    return tuple(map(int, value.split(".")))


def next_version(current, change):
    parts = list(parse(current))
    if change in ("major", "minor", "patch"):
        index = ("major", "minor", "patch").index(change)
        parts[index] += 1
        parts[index + 1:] = [0] * (2 - index)
        return ".".join(map(str, parts))
    if parse(change) <= tuple(parts):
        raise SystemExit(f"Version must be higher than {current}")
    return change


def previous(commit, path):
    if not re.fullmatch("[0-9a-f]{40}", commit):
        raise SystemExit("Invalid base commit")
    if commit == "0" * 40:
        return None
    def git(*args):
        return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()
    relative = path.relative_to(ROOT).as_posix()
    if not git("ls-tree", "--name-only", commit, "--", relative):
        # Both executables reported 0.1.0 before VERSION files were introduced.
        return "0.1.0"
    return git("show", f"{commit}:{relative}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", choices=(*PROJECTS, "both"))
    parser.add_argument("change", nargs="?", default="patch")
    parser.add_argument("--before", help="CI only: print increased versions without writing")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    changes = {}
    for project in PROJECTS if args.target == "both" else [args.target]:
        path = ROOT / f"kozar-{project}" / "VERSION"
        current = path.read_text().strip()
        if args.before:
            old = previous(args.before, path)
            if old and parse(current) > parse(old):
                print(f"{project}={current}")
            continue
        changes[path] = next_version(current, args.change)
    for path, value in changes.items():
        if not args.dry_run:
            path.write_text(value + "\n")
        print(f"{path.parent.name} -> {value}")


if __name__ == "__main__":
    main()
