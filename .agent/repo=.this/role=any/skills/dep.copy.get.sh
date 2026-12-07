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
#   - stdout carries the answer alone: from, loads, and version; the banner goes to
#     stderr, so stdout pipes clean
#   - from and loads are the realpaths of --from and the dep's package.json, trimmed
#     of the git root (the cwd, outside a repo) where they sit under it, so a path
#     reads the same on any clone; the root itself reads as .
#   - exit 0 = found; 1 = malfunction, a fault other than an absent dep
#     (node's own error is printed); 2 = bad input, or the dep is not reachable from --from
######################################################################
set -euo pipefail

# reject a flag that arrives with no value, before `shift 2` fails silent under set -e
# usage: require_value flag=<flag> value=<value>
require_value() {
  local flag="${1#flag=}"
  local value="${2#value=}"
  if [[ -z "$value" || "$value" == --* ]]; then
    echo "✋ ConstraintError: $flag needs a value" >&2
    echo "   └─ fix: pass a value after $flag, or run with --help" >&2
    exit 2
  fi
}

# trim the repo root from a path, for display only
# usage: asRepoRelative path=<path> root=<root>
asRepoRelative() {
  local path="${1#path=}"
  local root="${2#root=}"
  if [[ -n "$root" && "$path" == "$root" ]]; then echo "."; return; fi
  if [[ -z "$root" ]]; then echo "$path"; return; fi
  echo "${path#"$root"/}"
}

# parse args; rhx forwards its own selectors, which this skill ignores
FROM=""
DEP=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --from) require_value flag="$1" value="${2:-}"; FROM="$2"; shift 2 ;;
    --dep) require_value flag="$1" value="${2:-}"; DEP="$2"; shift 2 ;;
    --skill|--repo|--role) require_value flag="$1" value="${2:-}"; shift 2 ;; # rhx forwards its own selectors; not ours to read
    --help|-h|help) sed -n '3,/^######/{/^######/!p}' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "✋ ConstraintError: unknown arg '$1'" >&2; echo "   └─ fix: run with --help" >&2; exit 2 ;;
  esac
done

# fail fast on bad input, each with its fix
if [[ -z "$FROM" || -z "$DEP" ]]; then
  echo "✋ ConstraintError: --from and --dep are both required" >&2
  echo "   └─ fix: pass both, e.g. rhx dep.copy.get --from . --dep declastruct-aws" >&2
  exit 2
fi
if [[ ! -e "$FROM" ]]; then
  echo "✋ ConstraintError: --from '$FROM' does not exist" >&2
  echo "   └─ fix: pass a file or dir that exists, e.g. --from ." >&2
  exit 2
fi

# follow symlinks, as node does, to the dir the lookup starts from
FROM_REAL="$(realpath "$FROM")"
FROM_DIR="$FROM_REAL"
[[ -d "$FROM_DIR" ]] || FROM_DIR="$(dirname "$FROM_REAL")"

# ask node's own module lookup, from the file's own dir
# only an absent module exits 3; any other fault throws, and node exits 1 with its own error
LOOKUP_EXIT=0
FOUND="$(DEP="$DEP" FROM_DIR="$FROM_DIR" node -e '
  const fs = require("fs");
  try {
    const pkg = require.resolve(process.env.DEP + "/package.json", { paths: [process.env.FROM_DIR] });
    const real = fs.realpathSync(pkg);
    console.log(real);
    console.log(JSON.parse(fs.readFileSync(real, "utf8")).version);
  } catch (e) {
    if (e.code === "MODULE_NOT_FOUND") process.exit(3);
    throw e;
  }
')" || LOOKUP_EXIT=$?

# an absent dep is the caller's to fix
if [[ "$LOOKUP_EXIT" -eq 3 ]]; then
  echo "✋ ConstraintError: '$DEP' is not reachable from '$FROM_REAL'" >&2
  echo "   └─ fix: install the dep, or check the --from path" >&2
  exit 2
fi

# any other fault is a malfunction; node's own error is printed above
if [[ "$LOOKUP_EXIT" -ne 0 ]]; then
  echo "💥 MalfunctionError: the lookup of '$DEP' from '$FROM_REAL' failed (node exit $LOOKUP_EXIT)" >&2
  echo "   └─ fix: read the node error above" >&2
  exit 1
fi

# name the two fields the lookup printed: the package.json realpath, then the version
{ IFS= read -r PKG_REAL; IFS= read -r VERSION; } <<< "$FOUND"

# locate the git root, to trim display paths; outside a repo the cwd is the root, any other git fault is a malfunction
ROOT_STATUS=0
ROOT="$(LC_ALL=C git rev-parse --show-toplevel 2>&1)" || ROOT_STATUS=$?
if [[ $ROOT_STATUS -ne 0 && "$ROOT" == *"not a git repository"* ]]; then
  ROOT="$(pwd -P)"
elif [[ $ROOT_STATUS -ne 0 ]]; then
  echo "$ROOT" >&2
  echo "💥 MalfunctionError: git rev-parse failed" >&2
  echo "   └─ fix: read the git error above" >&2
  exit 1
fi
if [[ -n "$ROOT" ]]; then ROOT="$(realpath "$ROOT")"; fi

# the banner goes to stderr, so stdout carries the answer alone and pipes clean
{
  echo "🐢 lets peek..."
  echo ""
  echo "🐚 dep.copy.get --from $FROM --dep $DEP"
} >&2

# the answer, on stdout; the repo root is trimmed from paths for display only
echo "from: $(asRepoRelative path="$FROM_REAL" root="$ROOT")"
echo "loads: $(asRepoRelative path="$PKG_REAL" root="$ROOT")"
echo "version: $VERSION"
