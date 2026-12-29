#!/usr/bin/env python3
"""Install the official creator-only ZIP from a local file; never overwrite."""

import argparse
import re
import shutil
import stat
import zipfile
from pathlib import Path

NAME = "kinetic-style-forge"
PART = re.compile(r"[a-zA-Z0-9][a-zA-Z0-9._-]*\Z")
DIRS = {"references", "scripts", "templates"}
REQUIRED = {"SKILL.md", "scripts/scaffold-style.mjs", "templates/style-contract.json"}


def contents(archive):
    seen = set()
    payload = {}
    entries = archive.infolist()
    if len(entries) > 256 or sum(item.file_size for item in entries) > 4_000_000:
        raise ValueError("unexpectedly large creator archive")
    for item in entries:
        parts = item.filename.removesuffix("/").split("/")
        kind = stat.S_IFMT(item.external_attr >> 16)
        folder = item.is_dir()
        if (parts[0] != NAME or not all(PART.fullmatch(part) for part in parts)
                or parts[1:] == [] and not folder
                or kind not in (0, stat.S_IFDIR if folder else stat.S_IFREG)):
            raise ValueError(f"unsafe archive entry: {item.filename!r}")
        rel = "/".join(parts[1:])
        if rel.casefold() in seen:
            raise ValueError(f"duplicate archive entry: {item.filename!r}")
        seen.add(rel.casefold())
        if len(parts) == 1:
            continue
        if len(parts) == 2 and not folder and rel == "SKILL.md":
            pass
        elif parts[1] not in DIRS or len(parts) == 2 and not folder:
            raise ValueError(f"not a creator package entry: {item.filename!r}")
        if not folder:
            payload[rel] = archive.read(item)
    if not REQUIRED.issubset(payload):
        raise ValueError("not a complete Kinetic Style Forge creator package")
    return payload


def install(source, parent):
    with zipfile.ZipFile(source) as archive:
        payload = contents(archive)
    parent.mkdir(parents=True, exist_ok=True)
    target = parent / NAME
    target.mkdir()  # Must be new, including if an existing installation is empty.
    try:
        for name, data in payload.items():
            dest = target / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            with dest.open("xb") as out:
                out.write(data)
    except BaseException:
        shutil.rmtree(target)
        raise
    return target / "SKILL.md"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="local creator ZIP")
    parser.add_argument("skills_directory", type=Path, help="directory selected by the user")
    args = parser.parse_args()
    try:
        entry = install(args.archive, args.skills_directory)
    except (OSError, ValueError, RuntimeError, zipfile.BadZipFile) as error:
        parser.exit(1, f"Installation refused: {error}\n")
    print(f"Installed {entry}. Load it from your agent's skill picker or by path.")


if __name__ == "__main__":
    main()
