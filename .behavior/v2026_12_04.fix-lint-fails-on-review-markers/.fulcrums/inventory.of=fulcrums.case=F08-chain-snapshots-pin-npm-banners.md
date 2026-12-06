# F08 — the case6 chain snapshots keep npm's step banners unmasked

## .the fork

- mask npm's runner text (`> test:lint`, `> test:lint:biome`, `> true`, …) so a different npm cannot redden the suite
- keep it, since the banners are the evidence of which chain steps ran and in what order

## .taken

keep. case6 proves the `&&` order: `[t1]` shows every step's banner through `test:lint:practs`, and `[t2]` shows `test:lint:biome` and no later step. a masked banner erases exactly that proof. the npm under test is pinned beside the node binary the suite runs on (`NPM_BIN`), so it changes only when the repo's node changes — a deliberate bump, where a resnap is the review moment. `LC_ALL=C` pins the locale. the explicit asserts (`toContain('> test:lint:practs')`, `not.toContain`) stand beside each snapshot.

## .rework

clean: add one more `.replace` in `asMaskedOutput`, then resnap. no caller depends on the banners.

## .confidence

85%. lower because an npm major that adds an `npm error` block on a failed sub-run would force a resnap on a node bump; that is a visible, one-command cost, not a hidden one.

## .where

`src/practices/lint/lint-practs-command.declapract.integration.test.ts`, `asMaskedOutput` and case6.

## .verdict

best-guessed; awaits review.
