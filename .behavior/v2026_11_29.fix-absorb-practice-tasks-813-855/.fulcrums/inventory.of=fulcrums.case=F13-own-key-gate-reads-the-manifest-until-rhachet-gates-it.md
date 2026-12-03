# F13 — the own-key gate reads the keyrack manifest until rhachet gates it

## .the fork
#855 needs a test boot that refuses only a key the repo itself declares. rhachet's `keyrack.source({ mode: 'strict' })` gates every key the merged manifest names, role keys included.
- (a) wait for rhachet: ship no #855 fix until rhachet offers a source strict over own keys
- (b) the template reads the repo's own manifest and sources each own key by name, strict; the cure moves into rhachet later

## .taken
(b). the #855 fix is owed now: svc-app-usage-events cannot pass its stone 3.1 while every role key blocks its boot. the template's read is interim and named so: `define.invariant.test-suites-demand-only-own-keys.md` declares its removal, a case12 clamp keeps it in parity with rhachet's parse, and the cure is caught as a reseed dream for rhachet (`dreams/v2026_12_03.reseed.rhachet-keyrack-source-strict-over-own-keys.md`).

## .rework
clean: when rhachet ships the option, the template calls it and deletes its manifest read; no consumer file changes shape beyond `useKeyrack.ts`.

## .confidence
80%: the workaround is plain and documented; a reviewer may still weigh a second reader of rhachet's shape as worse than the wait

## .where
`src/practices/tests-node/best-practice/src/.test/useKeyrack.ts`; `.agent/repo=.this/role=any/briefs/define.invariant.test-suites-demand-only-own-keys.md`

## .verdict
open
