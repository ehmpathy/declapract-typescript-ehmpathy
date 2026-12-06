# F25 — a flag whose fix needs the adopter is unfixable by design

## .the fork
the 5.3 enroll-verif-test-intent review (i003, nitpick.1): `practiceFixCoverage` gains two `UNFIXABLE_BY_DESIGN` entries, which widens the exemption list of a coverage test.
- `cache bad-practices/on-disk-cache-without-serde` (#830)
- `provision-github bad-practices/implicit-package-privacy-unknowable` (#814, #817)
- (a) give each a `fix`, so the coverage test needs no exemption
- (b) flag each for a manual fix, and list it with its reason

## .taken
(b). each fix needs a value only the adopter knows:
- the serde depends on the shape of the cached value, which no fix can see
- `private` for a repo with no closed signal is the owner's choice; a written `true` blocks a public publish, and a written `false` opens a repo on a guess (F5, rule.forbid.fail-open-publicity)
a `fix` for either writes a guess. the coverage test still bites: an entry must carry its reason inline, and a bad-practice with no fix and no entry stays red.

## .rework
clean: each is one entry in the exemption list, and a `fix` can be added later with no ripple.

## .confidence
90%: both follow the pattern of the extant entries, each with a stated reason; the open read is whether a reviewer would rather see a partial fix

## .where
`src/practiceFixCoverage.declapract.integration.test.ts` `UNFIXABLE_BY_DESIGN`

## .verdict
open
