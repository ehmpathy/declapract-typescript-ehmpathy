# F7 — the pg-pool patch stays in this release; its retirement is a followup

## .the fork
the grader passes the `pg <-> pg-pool` dep cycle with no patch, so persist-with-rds's `patches/pg-pool.patch` (#748) no longer buys its lint result and still costs direct `new Pool()` callers their `Client` fallback.
- (a) retire it here: drop the patch, add a bad-practice that removes it from adopters, rewrite the pg-pool-patch suite
- (b) ship the grader alone; retire the patch in its own route, caught as a dream

## .taken
(b). the wish scopes this route to the cycle grader. retirement touches another practice, ships an adopter migration, and rewrites a suite; none of it changes whether the grader is correct.

## .rework
dirty. the retirement needs a bad-practice migration for adopters who already carry the patch, and it rewrites the pg-pool-patch suite.

## .confidence
70%. a reviewer or the director may prefer one release that both relaxes the gate and drops the patch the gate made moot.

## .where
`.dream/v2026_11_28.followup.retire-pg-pool-patch.md` · peer review r001 (repo-rules) blocker.2

## .verdict
open — for the director.
