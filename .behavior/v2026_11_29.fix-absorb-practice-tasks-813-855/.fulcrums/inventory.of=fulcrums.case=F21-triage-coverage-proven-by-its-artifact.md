# F21 — e7 (every task has an entry) is proven by the triage itself, not by a test in `src/`

## .the fork
the 5.3 behavior-experience-coverage review (blocker 3): e7 is a critipath, and no test in `src/` asserts the triage names every task in #813–#855.
- (a) add a test in `src/` that reads `1.vision.yield.md` and asserts each number appears with a verdict
- (b) e7's proof is the triage artifact, checked by review and by a one-shot read at verification

## .taken
(b). e7 is about a document a sender reads, not a behavior an adopter runs. a test in `src/` that reads a route doc couples the shipped package's suite to a route that archives once the pr merges; the test would then fail on an absent file, or be deleted, and either way it proves naught about any later release. the triage is read whole by the reviewer, linked first in the pr body, and checked at 5.3: each of the 43 numbers #813–#855 is named, and the three without a task entry (#827, #839, #843) are the prs the triage cites as prior fixes.

## .rework
clean: a route-level check (a guard judge that reads the triage) can land later with no change to `src/`.

## .confidence
75%: a reader could require of every critipath a test in the shipped suite, literally; this reads the catalog rule's "real test" as the strongest proof the experience admits

## .where
`1.vision.yield.md` `## the triage`; `1.vision.experience.case=4.sender-reads-its-entry.md`; `1.vision.experience.case=_.md` e7

## .verdict
open
