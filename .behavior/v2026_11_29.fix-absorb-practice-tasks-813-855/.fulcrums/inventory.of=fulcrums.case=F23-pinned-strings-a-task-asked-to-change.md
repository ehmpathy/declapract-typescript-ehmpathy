# F23 — a string a test pinned changes where a task in the window asked for it

## .the fork
the 5.3 enroll-verif-test-intent review (items 5, 6): two pinned expectations changed.
- the timestamp refusal header: `timestamps are forbidden in tracked files, prose and docs included` → `… in staged files`, the `fix:` line moved from `└─` to `├─`, and a `🥥 did you know?` hint was added
- the tests-node unit `testMatch` and its exclusions: `*.test.ts` → `*.test.{ts,tsx}`
- the i003 review (item 8) adds three snapshots of shipped output: the `enshard` job's `sparse-checkout` → a full checkout with node setup and cache restore; the install action's caller-callee `inputs: []` → `["ref"]`; `test:acceptance` gains `npm run --if-present test:acceptance:prepare` (react-native-expo, tests-expo, dev-tool-in-dependencies)
- (a) keep each pinned string, and add the new behavior beside it
- (b) re-expect each, as the task that asked for it says

## .taken
(b). each change is the task's own ask, listed in the triage the director approved with the vision:
- #836 and #844 item 1: the refusal is qualified, prints once, and ends on a hint that fits the file; the header names the staged set, which is what the hook reads. #681 pinned that a qualified header exists and prints verbatim; the test still pins the full header line, now with the words #836 set, and its title cites both
- #848 item 5: a react repo's `*.test.tsx` suites never ran under the unit config. a `CASES` override to `{ts,tsx}` keeps the parity assertion strict over the new set rather than relaxed
- #833: `enshard` runs `jest --listTests`, which needs the test tree and node; a sparse checkout of the configs listed no files. #822: the caller passes `ref`, so the callee declares it. #849: the acceptance pre-step seam
(a) cannot keep both true: one hook prints one header, and one config has one `testMatch`.

## .rework
clean: each is one string in a template and its test.

## .confidence
90%: both are named, scoped asks in the window; the only open read is whether a reviewer wants the old words kept as history, which a pinned test cannot carry

## .where
`src/practices/husky/best-practice/.husky/check.timestamps.sh`; `src/practices/husky/check.timestamps.play.declapract.integration.test.ts`; `src/checkTimestampsProbe.declapract.integration.test.ts`; `src/practices/tests-node/best-practice/jest.unit.config.ts`; `src/practices/tests-any/jest-testmatch.declapract.integration.test.ts`; `1.vision.yield.md` `## the triage`

## .verdict
open
