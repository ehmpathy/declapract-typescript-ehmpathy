# F12 — the grader keeps its shipped shape; redesigns peer review proposed wait for a second consumer

## .the fork
peer review (r10, r11) proposed five redesigns of the grader:
1. make the grader the single entry: call dpdm's programmatic api, or spawn it and read stdout, so no report file exists to go stale
2. move the ownership policy (`OWNER_OURS`) into `.dpdmrc.yaml` as an `ours:` key
3. add `--output json` to the grader, so `typecheckBestPracticeTemplates` reads one shape, not the printed tree
4. cap or collapse the `upstream` lines past N cycles, and let a crew acknowledge a cycle already ticketed upstream
5. reject any `.dpdmrc.yaml` entry that names a dependency, not only `node_modules`
6. run an adopter exclude entry end to end, through a real dpdm walk, to show an excluded ehmpathy dep goes unnamed
7. add `.dpdm` to the shipped biome ignore list, in case biome lints the `.cjs`
8. add a `.declapract.ts` drift check for the shipped grader
9. export the grader's pure parts (`gradeReport`, `renderGrade`) behind `require.main`, and let `typecheckBestPracticeTemplates` and `pg-pool-patch` assert on data, not the printed tree
10. a lint-owned fixture (`genAdopterOfLintPractice`) that other practices' tests consume, so none of them builds the lint gate itself
11. rotate each cycle on `name/inner` labels, not full pnpm paths, so a peer-hash change cannot move which package leads a dep group
12. guard the command against an absent `.dpdmrc.yaml`, which crashes the `EXCL` step with a bare stack

- (a) keep the shipped shape; record why in the grader and here
- (b) build each now

## .taken
(a):
1. dpdm walks and the grader grades, each with one job: the walk's flags stay in `test:lint:cycles`, where an adopter reads the gate, and the grader reads only dpdm's published `--output` json, so 40+ report fixtures prove each grade with no dpdm run. a grader that spawns dpdm would own its flags, its binary lookup, and its exit codes too. the programmatic api is not dpdm's published contract. the command deletes the report before dpdm runs, and pg-pool case6 [t3] proves a stale report cannot pass. the reason sits in the grader's `.note`
2. owner `ehmpathy` is the director's call (F2), not an adopter knob; a key in `.dpdmrc.yaml` would invite each adopter to widen "ours" and fork the rule
3. one test reads the printed total, and it cross-checks the grader against an independent read of the report; a json mode would make the two reads one, which removes the cross-check it exists for
4. a cap hides the cycles whose cure the wish asked be named. the largest fixture prints 7 lines; an ack list is a new adopter file and a new policy, a scope beyond this wish
5. a devDep entry with a citation is valid policy (#628); a check that rejects every dependency entry deletes those entries on the next apply. the readme says drop a prod-dep entry (A3, cell c09)
6. an exclude entry acts inside dpdm, which this repo pins and does not own; `lint-cycles-command` case3 [t2] proves the exact regex the command hands dpdm. an end-to-end run would test dpdm's own `--exclude`, at the cost of a real install per case
7. every positive `files.includes` glob in the shipped `biome.jsonc` ends in `.ts` (`**/src/**/*.ts`, `**/provision/**/*.ts`, `**/blackbox/**/*.ts`), so biome never reaches `.dpdm/grade.cycles.cjs`; `lint-cycles-command` case6 [t0] pins that. an ignore entry would be a second, redundant guard
8. a best-practice file with no `.declapract.ts` is checked EQUALS by default (`declapract-default-check-equals`), so declapract already flags any drift of an adopter's grader and its fix rewrites it; `grade.cycles.cjs.apply` proves the byte-equal write and a zero-byte second apply
9. the printed tree is what an adopter reads; the consumers that read it test that contract, and the real-install snaps (typecheck [t3] sections, pg-pool case6) would catch a render change that misleads. an export surface on a file copied into every adopter is a second contract to keep. the leaves now throw and the verdict sits outside the renderer, so an export is an additive step if a second consumer appears
10. the pg-pool clamp is the only cross-practice reader, and it retires with the pg-pool patch (F7, F10, `.dream/v2026_11_28.followup.retire-pg-pool-patch.md`); a shared fixture built for one reader that leaves soon is premature
11. the lead only picks which package line a mixed third-party cycle counts under; an ehmpathy member always leads (upstream). every consumer sorts the lines, and the pnpm path hash changes only on a reinstall with new peers
12. this predates the change, and the `.dpdmrc.yaml` declaration's fix writes the file whenever it is absent, so apply already repairs the condition the guard would report

## .rework
clean. each is additive to the grader or the check; no caller depends on its absence.

## .confidence
80%. (4) is the most taste-driven: if crews learn to skim the upstream block, a cap with a count is a small follow-on.

## .where
`lint/best-practice/.dpdm/grade.cycles.cjs` · peer review r10 items 7, 6 · r11 blocker 3, decomposition, omissions

## .verdict
open — for the director.
