#!/usr/bin/env bash
set -euo pipefail

if [[ $# != 1 || -z ${1:-} ]]; then
  echo 'Usage: bash scripts/stage-pages.sh <new-site-directory>' >&2
  exit 1
fi
repo=$(cd -- "$(dirname -- "$0")/.." && pwd)
# Refuse to reuse a directory that could contain files outside this allowlist.
mkdir -- "$1"
site=$(cd -- "$1" && pwd)
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT

cp -- "$repo/pages/"{index.html,style.css,specimens.js,quickstart.md,install.md,llms.txt,skill-manifest.json,install-skill.py} "$site/"
node "$repo/scripts/package-creator.mjs" "$scratch/kinetic-style-forge"
(cd "$scratch" && python3 -m zipfile -c "$site/kinetic-style-forge-creator.zip" kinetic-style-forge)
node "$repo/scripts/stage-pages-experiments.mjs" "$site/experiments"
