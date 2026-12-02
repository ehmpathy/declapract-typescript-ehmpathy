# F8 — #836: the timestamp refusal goes to stderr once

## .the fork
- write the refusal to stdout and to stderr, as #836 and rhachet-roles-ehmpathy#1021 do
- write it to stderr once

## .taken
stderr once. git's `hook.h` sets `RUN_HOOKS_OPT_INIT` with `.stdout_to_stderr = 1`, commented "the default behavior for all hooks except pre-push". so under `git commit` both writes reach the terminal on stderr, and every halt prints twice. the stdout copy helps only a caller that spawns the hook directly and reads stdout, as #1021's own test does; that test can read stderr. the qualified header and the 🥥 hint from #836 ship.

## .rework
clean: one extra `printf` per line, if the commander wants the second stream.

## .confidence
85%. the read is git's source, not a run; the doubled print is the one direct consequence.

## .where
`src/practices/husky/best-practice/.husky/check.timestamps.sh:185-188`; git `hook.h` (master).

## .verdict
ruled 2026-11-30 by the director: the lean stands.
