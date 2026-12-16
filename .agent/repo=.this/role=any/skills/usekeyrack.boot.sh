#!/usr/bin/env bash
######################################################################
# .what = run the shipped `useKeyrack` boot by hand, against real
#         rhachet keyrack, in a scratch repo you wrote: print what a
#         human sees at the start of a jest run, and its exit code
#
# .why  = a change to the tests-node `useKeyrack` template owes a
#         by-hand walk of the boot a mechanic meets (role key absent,
#         own key absent, ...), not only the jest suite that clamps it.
#         `node -r esbuild-register -e ...` from a scratch dir is not a
#         paved call, so each verification would improvise it
#
# usage:
#   rhx usekeyrack.boot --dir .temp/boot-walk/role-absent
#   rhx usekeyrack.boot --dir .temp/boot-walk/role-absent --grant DECLAPRACT_PROBE_OWN_KEY=probe
#   rhx usekeyrack.boot --dir .temp/boot-walk/prep --access prep --mode strict
#
# options:
#   --dir     a scratch dir that has `.agent/keyrack.yml` (required)
#   --access  test | prep | prod (default: test)
#   --mode    strict | lenient (default: strict, as the acceptance prepare calls it)
#   --owner   keyrack owner (default: declapract-probe, which has no host
#             manifest, so every key reads absent unless granted via --grant)
#   --grant   NAME=VALUE, set in the boot's env (os.envvar grant); repeatable
#
# guarantee:
#   - the boot runs in a child with only PATH, HOME, and each --grant in its
#     env (no CI, so the boot never skips), cwd = --dir
#   - --dir is made its own git repo first (`git init`, once), so keyrack
#     reads the scratch manifest, never this repo's
#   - stdout and stderr of the boot print verbatim, then its exit code;
#     a stderr equal to stdout (a refusal) prints as `(same as stdout)`
#   - exit = the boot's exit code (0 = boot ran clean, 2 = keyrack refused);
#     2 also for bad input to this skill
######################################################################
set -euo pipefail

# parse args first, so --help prints anywhere, even outside a repo
DIR=""
DIR_FLAGGED=false
ACCESS="test"
MODE="strict"
OWNER="declapract-probe"
GRANTS=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --dir) DIR="${2:-}"; DIR_FLAGGED=true; shift "$(( $# > 1 ? 2 : 1 ))" ;;
    --access) ACCESS="${2:-}"; shift "$(( $# > 1 ? 2 : 1 ))" ;;
    --mode) MODE="${2:-}"; shift "$(( $# > 1 ? 2 : 1 ))" ;;
    --owner) OWNER="${2:-}"; shift "$(( $# > 1 ? 2 : 1 ))" ;;
    --grant) GRANTS+=("${2:-}"); shift "$(( $# > 1 ? 2 : 1 ))" ;;
    --skill|--repo|--role) shift "$(( $# > 1 ? 2 : 1 ))" ;; # rhx forwards its own selectors; not ours to read
    --help|-h) sed -n '3,34p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "✋ ConstraintError: unknown option: $1" >&2; echo "   └─ fix: rhx usekeyrack.boot --help" >&2; exit 2 ;;
  esac
done

# find this repo; outside one, the template path has no root, so refuse with the fix
if ! ROOT="$(git rev-parse --show-toplevel 2>/dev/null)"; then
  echo "✋ ConstraintError: not inside a git repo" >&2
  echo "   └─ fix: cd <your declapract-typescript-ehmpathy clone> && rhx usekeyrack.boot --dir <dir>" >&2
  exit 2
fi
cd "$ROOT"

# validate input; each fix is a whole command a human can paste
if [[ -z "$DIR" ]]; then
  if [[ "$DIR_FLAGGED" == true ]]; then echo "✋ ConstraintError: --dir needs a value" >&2; else echo "✋ ConstraintError: --dir is required" >&2; fi
  echo "   └─ fix: rhx usekeyrack.boot --dir .temp/boot-walk/role-absent" >&2
  exit 2
fi
if [[ ! -f "$DIR/.agent/keyrack.yml" ]]; then
  echo "✋ ConstraintError: no .agent/keyrack.yml under --dir $DIR" >&2
  echo "   └─ fix: mkdir -p $DIR/.agent && printf 'org: ehmpathy\\nenv.test:\\n  - DECLAPRACT_PROBE_OWN_KEY\\n' > $DIR/.agent/keyrack.yml" >&2
  exit 2
fi
if [[ -z "$ACCESS" ]]; then
  echo "✋ ConstraintError: --access needs a value" >&2
  echo "   └─ fix: rhx usekeyrack.boot --dir $DIR --access prep" >&2
  exit 2
fi
case "$ACCESS" in test|prep|prod) ;; *)
  echo "✋ ConstraintError: --access must be test, prep, or prod; got $ACCESS" >&2
  echo "   └─ fix: rhx usekeyrack.boot --dir $DIR --access prep" >&2
  exit 2 ;;
esac
if [[ -z "$MODE" ]]; then
  echo "✋ ConstraintError: --mode needs a value" >&2
  echo "   └─ fix: rhx usekeyrack.boot --dir $DIR --mode lenient" >&2
  exit 2
fi
case "$MODE" in strict|lenient) ;; *)
  echo "✋ ConstraintError: --mode must be strict or lenient; got $MODE" >&2
  echo "   └─ fix: rhx usekeyrack.boot --dir $DIR --mode lenient" >&2
  exit 2 ;;
esac
if [[ -z "$OWNER" ]]; then
  echo "✋ ConstraintError: --owner needs a value" >&2
  echo "   └─ fix: rhx usekeyrack.boot --dir $DIR --owner declapract-probe" >&2
  exit 2
fi
for GRANT in "${GRANTS[@]+"${GRANTS[@]}"}"; do
  if [[ -z "$GRANT" ]]; then
    echo "✋ ConstraintError: --grant needs a value" >&2
    echo "   └─ fix: rhx usekeyrack.boot --dir $DIR --grant DECLAPRACT_PROBE_OWN_KEY=probe-own-value" >&2
    exit 2
  fi
  if [[ "$GRANT" != *=* ]]; then
    echo "✋ ConstraintError: --grant must be NAME=VALUE; got $GRANT" >&2
    echo "   └─ fix: rhx usekeyrack.boot --dir $DIR --grant DECLAPRACT_PROBE_OWN_KEY=probe-own-value" >&2
    exit 2
  fi
done

# the boot, as the shipped template runs it. esbuild-register is looked up from
# this repo, so the scratch dir may sit anywhere
TEMPLATE="$ROOT/src/practices/tests-node/best-practice/src/infra/useKeyrack.prep.ts"
ESBUILD_REGISTER="$(node -p "require.resolve('esbuild-register')")"
# the values ride argv, never the js source, so a quote in a path or flag cannot break the parse
COMMAND="const [template, env, owner, mode] = process.argv.slice(1); require(template).useKeyrack({ env, owner, mode })"

echo "🐢 lets ride..."
echo ""
echo "🐚 usekeyrack.boot --dir $DIR --access $ACCESS --mode $MODE"
echo "   ├─ owner: $OWNER"
echo "   ├─ grants"
if [[ ${#GRANTS[@]} -eq 0 ]]; then echo "   │  └─ (naught)"; fi
for INDEX in "${!GRANTS[@]}"; do
  GLYPH="├─"; if [[ "$INDEX" -eq $(( ${#GRANTS[@]} - 1 )) ]]; then GLYPH="└─"; fi
  echo "   │  $GLYPH ${GRANTS[$INDEX]%%=*}"
done

# make the scratch dir its own git repo, so keyrack reads its manifest, never this repo's
if [[ ! -d "$DIR/.git" ]]; then git init -q "$DIR"; fi

# run it in a child with a bare env, from the scratch dir
OUT_DIR="$(mktemp -d)"
set +e
(cd "$DIR" && env -i PATH="$PATH" HOME="$HOME" "${GRANTS[@]+"${GRANTS[@]}"}" \
  node -r "$ESBUILD_REGISTER" -e "$COMMAND" "$TEMPLATE" "$ACCESS" "$OWNER" "$MODE" >"$OUT_DIR/stdout" 2>"$OUT_DIR/stderr")
STATUS=$?
set -e

# a captured stream prints verbatim inside an open-close frame, so its own glyphs never read as this tree's
print_stream() {
  echo "   │  ├─"
  echo "   │  │"
  sed -e '/./,$!d' -e 's/^/   │  │  /' -e 's/ *$//' "$1" # drop the blank lines atop the stream; the frame opens with one
  echo "   │  │"
  echo "   │  └─"
}
echo "   ├─ stdout"
if [[ -s "$OUT_DIR/stdout" ]]; then print_stream "$OUT_DIR/stdout"; else echo "   │  └─ (naught)"; fi
echo "   ├─ stderr"
if [[ ! -s "$OUT_DIR/stderr" ]]; then echo "   │  └─ (naught)";
elif cmp -s "$OUT_DIR/stdout" "$OUT_DIR/stderr"; then echo "   │  └─ (same as stdout)";
else print_stream "$OUT_DIR/stderr"; fi
echo "   └─ boot exit: $STATUS"
rm -r "$OUT_DIR"

# close on the vibe that matches the exit, so a refusal reads apart from a clean boot
echo ""
if [[ "$STATUS" -eq 0 ]]; then echo "🐢 righteous!"; else echo "🐢 bummer dude..."; fi

exit "$STATUS"