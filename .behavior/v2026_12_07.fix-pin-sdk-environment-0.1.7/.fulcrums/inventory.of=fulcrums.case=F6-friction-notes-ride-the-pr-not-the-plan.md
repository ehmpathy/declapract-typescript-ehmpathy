# F6 — #18's friction notes ride the pr body, not the plan output

## .the fork

- the `enroll-impl-behavior-intent` lane (round 4, its fourth nitpick): the stubbed `AccountClient`
  credentials (case=4), the nested `sdk-aws-lambda` `0.1.5`, and the temp-key burst escape live only
  in the pr body; no line at `plan` or `apply` time points a consumer to them
- options: (a) surface them at plan time · (b) carry them in the pr body, gated, and leave the plan
  as declapract renders it

## .taken, why

- (b). declapract `0.13.27` has no channel for a free-form note on a passed or fixed check: a
  `check.minVersion` renders only the expected-vs-received diff, and a best-practice `package.json`
  has no place for prose. a pointer at plan time would need a custom `.declapract.ts` check that
  fails on purpose to print text, which turns a green consumer red to deliver a note
- the notes describe sdk-environment's contract, so their durable home is sdk-environment's own #18
  and release notes; this pr's body carries them for the reader of this change, gated on the route
  goal
- the consumer reads this repo's changelog, which release-please builds from the squash commit, so
  the commit body carries the consumer lines too: the `AccountClient` stub creds, the nested
  `sdk-aws-lambda` `0.1.5`, the temp-key burst escape, the two-apply absent cell, and the
  `devDependencies` copy to drop

## .rework

- clean: if declapract gains a notice channel, one line per note in the practice

## .confidence: 90%, why not higher

- an adopter who never reads the pr meets case=4 as a red test in their own suite; the error names
  the credential, not #18

## .where

- `.reviews/peer/5.1.execution.from_vision._.review.i004.*.r010._.given.by_peer.enroll-impl-behavior-intent.md`

## .verdict

- awaits council
