# F14 — the own section keeps the label `src`

## .the fork
the grader's first section lists every cycle the repo must cure. most sit in `src/`; a loop in a linked or workspace package (`../peer-pkg/src/…`, `packages/foo/src/…`, F13) sits outside it, yet prints under `src:`, and the error header says "1 cycle in this repo's own source".
- (a) keep `src:` and "own source"; the loop line carries `· in a package linked from outside this repo`, and the `why:` line says "or in a package it links"
- (b) rename the section `own:` (and the header "in what this repo must cure"), so the label covers every case it lists

## .taken
(a). `src` is the word an adopter reads first and the case it names covers nearly every run: a linked peer appears only in local work, never in cicd (the peer is absent there). the per-loop note resolves the one case where the label reads loose, at the line that needs it.

## .rework
clean. one label and one header string in `grade.cycles.cjs`, then a resnap: the grader and pg-pool-patch snaps, the vision demos, and the pr draft. no adopter tool parses the label; only this repo's tests assert the string (`src: 0 cycles` in pg-pool-patch and the grader suite), and they move with it.

## .confidence
80%. `own` is the more exact word; `src` is the more familiar one. a director who weights exactness over first read would pick (b).

## .where
`lint/best-practice/.dpdm/grade.cycles.cjs` (`asTreeLines`, `asOwnCycleRefusal`) · grade.cycles.cjs case11 snap · 5.3 has-ergonomics-validated

## .verdict
open — for the director.
