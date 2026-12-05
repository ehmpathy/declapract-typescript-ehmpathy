#!/usr/bin/env bash
######################################################################
# .what = report which copy of a dependency node loads from a given file
#
# .why  = a role skill reached through a symlink (`.agent/repo=<x>/…`)
#         imports its deps from its realpath, not from the repo root. so
#         the root pin of a dep can differ from the copy the skill runs.
#         this asks node's own module lookup, from the file's own dir, so
#         the answer is a read, never an argument
#
# usage:
#   rhx dep.copy.get --from .agent/repo=ghlitch/role=operator/skills/use.vpc.tunnel.ts --dep declastruct-aws
#   rhx dep.copy.get --from . --dep declastruct-aws      # as the repo root sees it
#
# options:
#   --from   a file or dir to look up from (required); symlinks are followed,
#            as node follows them when it loads a module
#   --dep    the package name to look up (required)
#
# guarantee:
#   - prints the realpath of --from, the dep's package.json realpath, and its version
#   - exit 0 = found; 2 = bad input, or the dep is not reachable from --from
######################################################################
set -euo pipefail

FROM=""
DEP=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --from) FROM="${2:-}"; shift 2 ;;
    --dep) DEP="${2:-}"; shift 2 ;;
    --skill|--repo|--role) shift 2 ;; # rhx forwards its own selectors; not ours to read
    --help|-h|help) sed -n '2,24p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "✋ ConstraintError: unknown arg '$1'" >&2; echo "   └─ fix: run with --help" >&2; exit 2 ;;
  esac
done

if [[ -z "$FROM" || -z "$DEP" ]]; then
  echo "✋ ConstraintError: --from and --dep are both required" >&2
  echo "   └─ e.g. rhx dep.copy.get --from . --dep declastruct-aws" >&2
  exit 2
fi
if [[ ! -e "$FROM" ]]; then
  echo "✋ ConstraintError: --from '$FROM' does not exist" >&2
  exit 2
fi

FROM_REAL="$(realpath "$FROM")"
FROM_DIR="$FROM_REAL"
[[ -d "$FROM_DIR" ]] || FROM_DIR="$(dirname "$FROM_REAL")"

# ask node's own module lookup, from the file's own dir
FOUND="$(DEP="$DEP" FROM_DIR="$FROM_DIR" node -e '
  const fs = require("fs");
  try {
    const pkg = require.resolve(process.env.DEP + "/package.json", { paths: [process.env.FROM_DIR] });
    const real = fs.realpathSync(pkg);
    console.log(real + "\t" + JSON.parse(fs.readFileSync(real, "utf8")).version);
  } catch (e) { process.exit(3); }
')" || {
  echo "✋ ConstraintError: '$DEP' is not reachable from '$FROM_REAL'" >&2
  echo "   └─ fix: install the dep, or check the --from path" >&2
  exit 2
}

PKG_REAL="${FOUND%%$'\t'*}"
VERSION="${FOUND##*$'\t'}"
ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"

echo "🐢 sweet"
echo ""
echo "🐚 dep.copy.get --from $FROM --dep $DEP"
echo "   ├─ from (realpath): ${FROM_REAL#"$ROOT"/}"
echo "   ├─ loads: ${PKG_REAL#"$ROOT"/}"
echo "   └─ version: $VERSION"
