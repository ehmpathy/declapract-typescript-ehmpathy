# F01 — a `git grep` error exits 1 as a malfunction, not 2 as a marker

## .the fork
- a: keep the cure's shape: `[ $? -eq 1 ] || { echo 'marker remains' >&2; exit 2; }`, so every non-1 exit reads as a marker
- b: split the three exits: 1 → pass, 0 → `ConstraintError` exit 2, any other → `MalfunctionError` exit 1

## .taken
b. git grep exits 128 outside a git repo, and 2+ on a bad pattern. the cure prints "a declapract review marker remains" for that case. that names a defect that does not exist and a fix that will not help (`rule.require.errors-name-the-fix`, `rule.require.exit-code-semantics`).

## .rework
clean: one command string in `best-practice/package.json`, plus its snapshot.

## .confidence — 85%
the commander may prefer the proven one-liner verbatim, since it is shorter and already green in a service.

## .where
`src/practices/lint/best-practice/package.json` → `test:lint:practs`

## .verdict
awaited — commander review.
