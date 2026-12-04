# F09 — the self-match break stays `@declapract[:]review`

## .the fork

- `@declapract[:]review` — the form the cure shipped and the vision named
- `@declapract:revie[w]` — a reviewer's proposal, to rule out any `[:` class-name read on macOS

## .taken

keep `[:]`. in POSIX ERE (IEEE 1003.1, 9.3.5), a character-class name is `[:name:]` and is recognized only INSIDE a bracket expression, after its open `[`. in `[:]` the open `[` begins the bracket, and its sole member is the literal `:`; no `[:` sequence sits inside a bracket, so no engine — glibc, BSD libc, or pcre — reads a class name. git grep -E hands the pattern to the platform regcomp, so the read is the standard's, not linux's. both forms break the self-match equally; a swap buys no safety and churns the shipped command the vision and its tests name.

## .rework

clean: a one-token edit in the template and the three asserts that quote it.

## .confidence

90%. the standard settles it; the residual is that no macOS run has been observed. 5.3.verification owns that observation.

## .where

`src/practices/lint/best-practice/package.json`, `test:lint:practs`.

## .verdict

best-guessed; awaits review.
