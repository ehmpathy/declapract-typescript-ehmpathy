# F04 — the scan covers every tracked file, not only `src/`

## .the fork
- a: `git grep … -- .` — every tracked file
- b: `git grep … -- src` — source only

## .taken
a. markers land outside `src/`: `serverless.yml` (`# @declapract:review`), `config/*.json` (a `"@declapract:review"` key), `provision/`. the cure scans `-- .` and was proven red on a `serverless.yml` marker.

## .rework
clean: the pathspec of one command.

## .confidence — 90%
an adopter that tracks vendored docs which quote the marker word would go red. none is known.

## .where
`src/practices/lint/best-practice/package.json` → `test:lint:practs`

## .verdict
awaited — commander review.
