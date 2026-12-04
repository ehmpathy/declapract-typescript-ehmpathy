# F02 — this repo's own root `test:lint` gains no `test:lint:practs`

## .the fork
- a: wire the check into this repo's root `package.json` too
- b: ship it in the practice only; leave the root `test:lint` as is

## .taken
b. this repo is the marker emitter. its tracked `src/` carries the marker word as source, test assertion, snapshot, and readme prose: 177 lines under `src/`, by `grepsafe`. the check would go red here on day one, with no marker a human could clear. the root `test:lint` already diverges from the practice (it omits `test:lint:cycles`), so the root is not a self-application target for this command.

## .rework
clean: one command line in the root `package.json`, if a future scope is wanted (e.g. a pathspec that excludes `src/`).

## .confidence — 80%
a reviewer may want self-application with an exclude. that adds a skip path to a gate whose value is zero skips.

## .where
root `package.json` → `test:lint`

## .verdict
awaited — commander review.
