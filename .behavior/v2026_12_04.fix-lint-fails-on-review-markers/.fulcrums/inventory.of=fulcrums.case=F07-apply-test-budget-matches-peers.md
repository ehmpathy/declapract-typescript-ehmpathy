# F07 — the apply test's budget matches its peers

## .the fork

a peer reviewer (arch-hazards-behavior, i001 nitpick.2) flags `jest.setTimeout(180_000)` and the `useBeforeAll(..., 170_000)` budgets in `lint-practs-command.declapract.integration.test.ts` as a time-assumption hazard: on a loaded runner, a fixed budget could turn a correct run into a timeout. options:

- **keep** the 180s / 170s budget, as the peer apply tests do
- **raise** it, or read it from an env var

## .taken, and why

keep. the budget is the repo's convention for a test that drives `executeApply`: `.dpdmrc.yaml.declapract.integration.test.ts` and `logs/src-markers.declapract.integration.test.ts` both carry `jest.setTimeout(180_000)`, and the `.dpdmrc.yaml` peer uses `useBeforeAll(..., 170_000)`. measured: the whole gate suite, both applies included, runs in 4s (`rhx git.repo.test --what integration --scope lint-practs-command`), about 2% of the budget. a configurable budget for one file would diverge from every peer for a margin no run has come near.

## .rework

clean: one constant per file. if ci ever times out here, the same raise belongs in every apply test at once, as its own change.

## .confidence

90%. not higher because ci runners are slower than this box; the 45x margin is the reason it is not lower.

## .where

`src/practices/lint/lint-practs-command.declapract.integration.test.ts`: `jest.setTimeout`, and both `useBeforeAll` calls in case7.
