# F11 — no whole-workflow snapshot

## .the fork

- (a) snapshot each whole shipped workflow, so any step change anywhere reddens a snapshot
- (b) keep the declapract exact-match check as the whole-file guard, and snapshot only the close steps the clamp parses

## .taken

(b). the workflows have no `.declapract.ts`, so the check compares every byte of each template on every consumer. a whole-file snapshot would repeat that grade. the clamp snapshot adds a per-site read of the close step as parsed fields. no whole-workflow snapshot of these templates exists in this repo today.

## .rework

clean. if a reviewer prefers (a), add one `toMatchSnapshot` of each template's text to the clamp file; no template changes.

## .confidence — 88%, why not higher

a peer reviewer (behavior-intent-coverage, r008) asks for it. the exact-match check already covers the same surface, but a snapshot reads better in a pr diff.

## .where

`src/practices/cicd-service/vpcTunnelCloseGuard.declapract.integration.test.ts` `[case2]` · peer review r008 nitpick.1.

## .verdict

best-guessed, per S1.
