# F3 — strip integrity hashes before the scan, instead of the edge change

## .the fork

- A: widen the meridiem left edge to the base64 alphabet (shipped, F1 ruled by the director)
  - the smallest change that clears svc-ads; it costs the accepted loss, and the F2 residual stays
- C: strip `sha(256|384|512)-<base64>=*` tokens with `sed` before the grep, as `DURATION_PATTERN` strips a known-shape token, with line numbers kept
  - it closes F2 and any later form a hash can hit, and it needs no loosened edge, so the accepted loss would not exist
  - it matches by content shape, so it is no exemption under `rule.forbid.timestamp-hook-exemptions`

## .taken: A, why

- the director chose the edge over the options offered, for the unblock of svc-ads today. C was not among them
- C is a new mechanism in a locked hook: a pre-scan filter whose own edges (npm, pnpm, yarn forms; a hash glued to a key; a hash split by a wrap) need the same probe walk this route spent on the edge. it cannot be proven in the time left before the switch
- C covers only prefixed integrity tokens. a bare base64 blob (`Ab/４AM/xYz` in the test table) is outside it, so C does not retire the edge change for every shape
- the two can compose: C later would close F2 and let a later release narrow the edge back

## .rework: dirty, for adopters

- the lock hashes the whole hook, so a switch from A to C is one more release for every adopter, and the accepted loss would stay live until then

## .confidence: 55%, why not higher

- the reviewer's case for C is strong on F2 and on the loss. what is unmeasured: how many lockfile shapes carry a base64 token with no `sha` prefix, and how a strip behaves across a wrapped line
- no probe of C was run

## .where

- `src/practices/husky/best-practice/.husky/check.timestamps.sh`, near `DURATION_PATTERN`
- raised by the enroll-impl-arch-defects lane, round 3, point 1

## .verdict

- unresolved: awaits the director. caught as a dream: `v2026_12_15.fix.timestamp-hook-strip-integrity-hashes-before-scan.md`
