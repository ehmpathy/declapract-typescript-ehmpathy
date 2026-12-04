# F05 — `test:lint:practs` sits last in the `test:lint` chain

## .the fork
- a: last, after biome, cycles, and deps, as the cure placed it
- b: first, since it is the cheapest check (one grep, milliseconds) and fails fastest

## .taken
a. the `&&` chain stops at the first failure either way, so each order hides one failure class behind another for a ci round. last matches the proven cure, and the template change is a pure append to the extant value.

## .rework
clean: the order of one command string.

## .confidence — 75%
first has a real case: an upgrade that stamps markers often also trips biome, and the driver would see the to-do list one round sooner.

## .where
`src/practices/lint/best-practice/package.json` → `test:lint`

## .verdict
awaited — commander review.
