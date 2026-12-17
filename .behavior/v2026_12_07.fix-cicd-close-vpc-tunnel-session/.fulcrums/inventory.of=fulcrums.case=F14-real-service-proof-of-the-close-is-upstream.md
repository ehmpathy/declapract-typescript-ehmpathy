# F14 — real-service proof of the close lives upstream, and in the pr's run evidence

## .the fork

- (a) this repo adds a test that calls the real ssm session end, with a session-scoped grant, and a real denied-grant case
- (b) this repo proves the template, its clamp, and the real apply; the real session end is proven where the call is written (declastruct-aws #154, ghlitch #244), and the gate's behavior on cancel is shown by run evidence that joins the pr

## .taken

(b). this repo ships a workflow template. the call that ends a session is code in two other repos, both unmerged, so a test here would need a live aws account, a bastion, and a grant this repo does not own, to prove code it does not contain. a copy of the github expression evaluator in a test would prove the copy, which is the fake test the strictness bar forbids. the run evidence is the honest proof of the gate: a real run on cancel and on a gated-off open, linked in the pr before the draft lifts (the ship gate, F8).

## .rework

clean. if the wisher wants a live test in this repo, it is one new integration test and a keyrack entry, with no template change.

## .confidence — 78%, why not higher

the verification rule reads strict: every external contract owes a real test somewhere. the rule says "somewhere", which the upstream tests satisfy once they merge, and until then the pr stays a draft. a reviewer may still want the evidence earlier.

## .where

`5.3.verification.yield.md` (behavior coverage table) · `5.1.execution.from_vision.yield.md` (the ship gate) · F8, F2.

## .verdict

best-guessed.
