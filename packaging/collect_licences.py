"""Collect open-source package licences from frontend/package.json into src/data/licences.json."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "frontend" / "src" / "data" / "licences.json"


def main() -> None:
    pkg = json.loads((ROOT / "frontend" / "package.json").read_text(encoding="utf-8"))
    deps = sorted((pkg.get("dependencies") or {}).keys())
    entries = []
    for name in deps:
        pkg_json = ROOT / "frontend" / "node_modules" / name / "package.json"
        if not pkg_json.exists():
            continue
        meta = json.loads(pkg_json.read_text(encoding="utf-8"))
        entries.append(
            {
                "name": name,
                "version": meta.get("version", ""),
                "license": meta.get("license", "See package repository"),
            }
        )
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(entries, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
