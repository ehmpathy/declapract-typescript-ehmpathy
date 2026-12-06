# S01 — the gate's message explains why, and recommends no reword

## .said

no reword recommendation. and explain the "why" for why this is linted against.

(the commander, inline on pr #952, at the `test:lint:practs` command in the gate snapshot)

## .settled

- the `ConstraintError` drops the advice to reword a line that only quotes the word
- the `ConstraintError` says why a marker fails ci: each marker is an open ask an upgrade left, and it would ship unanswered
- the practice readme drops the reword advice too

## .landed

| where | what |
|---|---|
| `src/practices/lint/best-practice/package.json` | the gate's `ConstraintError` text |
| `src/practices/lint/best-practice/.declapract.readme.md` | the gate's description |
| `src/practices/lint/lint-practs-command.declapract.integration.test.ts` | case5b asserts the why, not the reword |
