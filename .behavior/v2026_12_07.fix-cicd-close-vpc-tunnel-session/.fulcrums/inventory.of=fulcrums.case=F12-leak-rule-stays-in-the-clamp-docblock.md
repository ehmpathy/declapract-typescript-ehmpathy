# F12 — the leak rule stays in the clamp docblock

## .the fork

- (a) start an `inventory.of=invariant` in this repo and itemize "a tunnel open has an always-run close" there, with its enforcement kinds
- (b) keep the rule in the clamp's `.what`/`.why` header, where the test that enforces it lives

## .taken

(b). this repo has no invariant inventory today; the first entry would create the whole practice of one, which is far past the wish's bound (the cicd practice templates). the header names the rule, its reason, and its teeth.

## .rework

clean. a later pr adds the inventory and replaces the header text with a cited id; no template changes.

## .confidence — 82%, why not higher

a peer reviewer (enroll-impl-arch-defects, r011) names `rule.avoid.unitemized-constraints`, a nitpick-level rule, and the rule is right in the abstract.

## .where

`src/practices/cicd-service/vpcTunnelCloseGuard.declapract.integration.test.ts` header · peer review r011 nitpick.5.

## .verdict

best-guessed, per S1.
