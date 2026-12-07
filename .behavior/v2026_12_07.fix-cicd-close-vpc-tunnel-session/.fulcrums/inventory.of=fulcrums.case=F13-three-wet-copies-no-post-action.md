# F13 — three wet copies, no post action

## .the fork

- (a) a repo-local javascript action with a `post:` step, so a forgotten close is impossible
- (b) three copies of the open id, the gate, and the close step, with a clamp that fails when a copy drifts

## .taken

(b). the templates ship to consumers as exact-match files; a javascript action adds a runtime, a build, and a path under `.github/actions/` that every consumer must also receive. the wish asks for a close step in an always-run position, and the clamp grades each copy.

## .rework

clean. if a reviewer prefers (a), the three copies become one `uses:` line each and the clamp reads the action; no consumer change beyond the new directory.

## .confidence — 80%, why not higher

the structural option removes a class of drift. the reviewer (r011) itself calls the action "a follow-up nitpick" and the clamp "the right guard" for WET templates.

## .where

`1.vision.yield.md` ("no new job, no reusable action") · peer review r011 nitpick.

## .verdict

best-guessed, per S1.
