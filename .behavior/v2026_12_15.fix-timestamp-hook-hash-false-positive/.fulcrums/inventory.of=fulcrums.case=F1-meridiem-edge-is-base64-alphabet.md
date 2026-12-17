# F1 — the meridiem left edge excludes the base64 alphabet, not letters only

## .the fork

- A: `(^|[^0-9A-Za-z:])`, as #1056 proposes. it clears the reported hash
  - `/` or `+` before the hour still halts inside a hash
- B: `(^|[^0-9A-Za-z:/+])`. it clears every base64 shape
  - `/meetings/４pm` and `+４pm` now pass in prose

## .taken: B, why

- the rate for A's residual is ≈ 2.3e-5 per sha512 hash, ≈ 7% of 3,000-hash lockfiles, re-rolled on each dep change
- the probe halts `abc/４AM/xyz` under A
- B's loss (`/meetings/４pm`, `+４pm`) is a rare prose shape. its colon variants still halt via `FORM_COLON`

## .rework: clean

- one character class in one line, plus the test entries that pin `/` and `+`

## .confidence: 85%, why not higher

- the rate is computed from a uniform-alphabet argument, not simulated
  - an ad hoc node run was not paved
  - the 1,234-hash lockfile of this repo is consistent with it (0 hits, ≈ 0.7 and ≈ 0.03 expected) but too small to confirm it
- the commander may prefer the issue's exact text for traceability

## .where

- `src/practices/husky/best-practice/.husky/check.timestamps.sh:120`
- `1.vision.yield.md` § the solution, § pushback footnote

## .verdict

- ruled by the director, at the vision approval on the route's drive-on: ship B, the base64 edge, with its accepted loss. the loss is pinned in five pass-table cases and named in the hook header
- the other lever the director set: the release stays a human grant (`git.release.uses`)
