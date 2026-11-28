# F8 — the root `.husky/check.lockfile.sh` pnpm-lock line stays, as practice output

## .the fork
peer review read the pnpm-lock block in this repo's root `.husky/check.lockfile.sh` as a hand-edit outside the husky practice.
- (a) keep it: the husky template already declares the same block; the root line is its self-application
- (b) revert the root line, and let the self-application test redden until a re-apply restores it

## .taken
(a). `src/practices/husky/best-practice/.husky/check.lockfile.sh` lines 12–13 declare the block on main; the root copy matches the template byte for byte.

## .rework
clean. a one-hunk revert, with no caller.

## .confidence
95%. the only doubt is whether this branch should carry a self-application hunk at all, rather than a separate chore.

## .where
`.husky/check.lockfile.sh` · peer review r001 (repo-rules) blocker.1

## .verdict
open — for the director.
