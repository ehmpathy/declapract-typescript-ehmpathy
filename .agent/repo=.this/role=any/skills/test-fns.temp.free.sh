#!/usr/bin/env bash
######################################################################
# .what = measure, then free, this worktree's own test-fns temp dir
#         (/tmp/test-fns/<worktree-dirname>), and print the disk after
#
# .why  = genTempDir keeps every dir a run makes until the run's own
#         autoprune teardown reclaims it, or a 24h age gate does. a run
#         with no teardown wired (or one killed mid-suite) leaves full
#         pnpm installs in /tmp, and a shared box fills. this frees only
#         the dir this worktree owns, never a peer's
#
# usage:
#   rhx test-fns.temp.free                 # plan: measure only
#   rhx test-fns.temp.free --mode apply    # free it
#
# options:
#   --mode plan|apply           plan measures only (default); apply frees the dir
#   --skill|--repo|--role <v>   selectors rhx forwards on its own; each takes a
#                               value, and the skill ignores them
#
# guarantee:
#   - touches only <root>/<worktree-dirname>, never a peer dir;
#     <root> = $TEST_FNS_ROOT, else /tmp/test-fns
#   - refuses (exit 2) while a jest run from this worktree is live,
#     probed once to report and again just before the delete
#   - a fault in the live-run or size probe fails loud (exit 1), never deletes
#   - plan by default; apply removes the dir, then re-measures
#   - exit 0 = done, 1 = malfunction, 2 = constraint (bad arg, no repo, live run)
######################################################################
set -euo pipefail

# print the header block above, the lines between the first two rules
asHelp() {
  awk '/^#{20,}$/ { rules++; if (rules == 2) exit; next } rules == 1 { sub(/^# ?/, ""); print }' "$0"
}

MODE="plan"
while [ $# -gt 0 ]; do
  case "$1" in
    --mode)
      # a flag with no value names the fix, never a raw `shift` error
      if [ $# -lt 2 ] || [[ "$2" == -* ]]; then echo "✋ ConstraintError: --mode needs a value" >&2; echo "   └─ fix: rhx test-fns.temp.free --mode plan|apply" >&2; exit 2; fi
      MODE="$2"; shift 2 ;;
    --skill|--repo|--role)
      # rhx forwards its own selectors; a flag where their value belongs is a malformed call
      if [ $# -lt 2 ] || [[ "$2" == -* ]]; then echo "✋ ConstraintError: $1 needs a value" >&2; echo "   └─ fix: rhx test-fns.temp.free [--mode plan|apply]" >&2; exit 2; fi
      shift 2 ;;
    run) shift ;;
    -h|--help) asHelp; exit 0 ;;
    *) echo "✋ ConstraintError: unknown arg: $1" >&2; echo "   └─ fix: rhx test-fns.temp.free [--mode plan|apply]" >&2; exit 2 ;;
  esac
done
if [ "$MODE" != "plan" ] && [ "$MODE" != "apply" ]; then
  echo "✋ ConstraintError: --mode must be plan or apply, got: $MODE" >&2
  echo "   └─ fix: rhx test-fns.temp.free --mode plan|apply" >&2
  exit 2
fi

if ! ROOT="$(git rev-parse --show-toplevel 2>/dev/null)"; then
  echo "✋ ConstraintError: not inside a git worktree" >&2
  echo "   └─ fix: run from within the worktree whose temp dir you want freed" >&2
  exit 2
fi
NAME="$(basename "$ROOT")"
TMP_ROOT="${TEST_FNS_ROOT:-/tmp/test-fns}"
TMP_ROOT="${TMP_ROOT%/}" # a slash at the end must not trip the guard below
DIR="${TMP_ROOT}/${NAME}"

# the delete below must only ever reach this worktree's own dir, never the root or a peer
if [ -z "$NAME" ] || [ "$NAME" = "/" ] || [ "$NAME" = "." ] || [ "$(dirname "$DIR")" != "$TMP_ROOT" ]; then
  echo "💥 MalfunctionError: the worktree name resolved to an unsafe dir" >&2
  echo "   ├─ dir: ${DIR}" >&2
  echo "   └─ fix: run from inside a worktree whose dir has a name" >&2
  exit 1
fi

LINK="${ROOT}/.temp/genTempDir.symlink"
LINK_TARGET="none"
# `readlink -f` resolves a dangled link to its absent target and still exits 0, so test the target
if [ -L "$LINK" ] && [ -e "$LINK" ]; then LINK_TARGET="$(readlink -f "$LINK")"; fi
if [ -L "$LINK" ] && [ ! -e "$LINK" ]; then LINK_TARGET="dangles, to $(readlink "$LINK")"; fi

# the first jest runner process from this worktree, or empty. a runner is a process whose argv
# names a jest executable or jest's worker; a cmdline that merely mentions jest (an editor on
# jest.unit.config.ts, a commit message) is not one. pgrep exits 1 on no match; any other code is
# a broken probe, which must block the delete
getOneLiveRun() {
  local status=0 procs proc word words
  # the probe's own stderr rides in, so a fault shows as a branch under the header, never above it
  procs="$(pgrep -af 'jest' 2>&1)" || status=$?
  if [ "$status" -gt 1 ]; then
    echo "💥 MalfunctionError: the live-run probe failed, so a live jest run cannot be ruled out" >&2
    echo "   ├─ probe: pgrep -af jest (exit ${status})" >&2
    echo "   ├─ cause: ${procs:-(no output)}" >&2
    echo "   └─ fix: check that pgrep (procps) is installed, then rerun" >&2
    exit 1
  fi
  while IFS= read -r proc; do
    [[ "$proc" == *"$ROOT"* ]] || continue
    [[ "$proc" == *"test-fns.temp.free"* ]] && continue
    read -ra words <<< "$proc"
    for word in "${words[@]}"; do
      if [[ "$word" == "jest" || "$word" == */jest || "$word" == */jest.js || "$word" == */jest-worker/* ]]; then
        echo "$proc"
        return 0
      fi
    done
  done <<< "$procs"
}

# the disk the root sits on, so the figure follows the dir this run acts on
asDiskLine() {
  local at="$TMP_ROOT"
  [ -d "$at" ] || at="$(dirname "$TMP_ROOT")"
  df -h "$at" | awk 'NR==2 {print $5 " used, " $4 " free, on " $6}'
}

refuseLiveRun() {
  echo "✋ ConstraintError: a jest run from this worktree is live" >&2
  echo "   ├─ live: $(echo "$1" | cut -c1-160)" >&2
  echo "   └─ fix: let it finish, or stop it, then rerun" >&2
  exit 2
}

LIVE="$(getOneLiveRun)"

SIZE_BEFORE="absent"
if [ -d "$DIR" ]; then
  # the probe's own stderr rides in, so a fault shows as a branch under the header, never above it
  if ! SIZE_LINE="$(du -sh -- "$DIR" 2>&1)"; then
    echo "💥 MalfunctionError: could not measure the dir" >&2
    echo "   ├─ dir: ${DIR}" >&2
    echo "   ├─ cause: ${SIZE_LINE:-(no output)}" >&2
    echo "   └─ fix: check read access to ${DIR}, then rerun" >&2
    exit 1
  fi
  SIZE_BEFORE="${SIZE_LINE%%[[:space:]]*}"
fi

echo "🐢 heres the wave..."
echo ""
echo "🐚 test-fns.temp.free --mode ${MODE}"
echo "   ├─ host: $(hostname)"
echo "   ├─ link: ${LINK_TARGET}"
echo "   ├─ dir: ${DIR}"
echo "   ├─ size: ${SIZE_BEFORE}"
# only an apply measures twice, so only an apply calls the list `before`
if [ "$MODE" = "apply" ]; then echo "   ├─ all of ${TMP_ROOT}, before the free (read only)"; fi
if [ "$MODE" = "plan" ]; then echo "   ├─ all of ${TMP_ROOT} (read only)"; fi
# a report only: an empty root, a vanished entry, or the head cut must never fail the run
shopt -s nullglob
ENTRIES=("${TMP_ROOT}"/*)
shopt -u nullglob
if [ ${#ENTRIES[@]} -eq 0 ]; then echo "   │  └─ (empty)"; fi
if [ ${#ENTRIES[@]} -gt 0 ]; then
  # each entry is a middle branch, save the last, which closes the tree
  # each entry reads `<size> · <path>`; du's raw tab would misalign as sizes vary in width
  { du -sh "${ENTRIES[@]}" 2>/dev/null || true; } | sort -rh | head -15 \
    | awk -F '\t' '{ line = $1 " · " $2; if (NR > 1) print "   │  ├─ " prior; prior = line } END { if (NR > 0) print "   │  └─ " prior }' || true
fi
echo "   │"

# a live run closes the tree on the disk line; the refusal below says why, once
if [ -n "$LIVE" ]; then
  echo "   └─ disk: $(asDiskLine)"
  refuseLiveRun "$LIVE"
fi

if [ "$MODE" = "plan" ]; then
  echo "   └─ disk: $(asDiskLine)"
  echo ""
  # an absent dir has naught to free, so the plan offers no apply
  if [ "$SIZE_BEFORE" = "absent" ]; then echo "🐢 righteous! naught to free"; exit 0; fi
  echo "🥥 run with --mode apply to free it"
  exit 0
fi

if [ "$SIZE_BEFORE" = "absent" ]; then
  # the freed line says why naught was freed; the closer does not say it again
  echo "   ├─ freed: naught, the dir is absent"
  echo "   └─ disk: $(asDiskLine)"
  echo ""
  echo "🐢 righteous!"
  exit 0
fi

# re-probe just before the delete, so a run that began after the report is still refused
LIVE="$(getOneLiveRun)"
if [ -n "$LIVE" ]; then
  echo "   └─ disk: $(asDiskLine)"
  refuseLiveRun "$LIVE"
fi

rm -rf -- "$DIR"
echo "   ├─ freed: ${SIZE_BEFORE}"
echo "   └─ disk: $(asDiskLine)"
echo ""
echo "🐢 righteous! dir freed"
