# fix(lint): the dep-cycle check grades the repo's own code, not cycles a dep ships

`test:lint:cycles` keeps its full walk: dpdm still reads `src/**` and every module it reaches in
node_modules. the gate changes. dpdm writes its cycles to `.temp/dpdm.cycles.json`, and a new shipped
grader, `.dpdm/grade.cycles.cjs`, sorts each cycle by where it lives:

| cycle lives in | gate | output |
|---|---|---|
| the repo's own source | **fail**, exit 2 | each cycle named, `✋ ConstraintError` with the fix |
| a package whose repo is `github.com/ehmpathy/…` | pass | each cycle named file by file under `upstream`, so the cure goes there |
| any other package | pass | one line per package: `name@version · owner/repo · N cycles` |
| (report absent, not json, or misshaped) | **fail**, exit 1 | `💥 MalfunctionError` names the report |

a published dep never imports the adopter's `src/`, so a cycle sits wholly in one place, and the
place decides who can cure it. a cycle with any own file, or through a package linked from outside
the repo, grades as own. a red gate now always means code this repo can cure.

## what an adopter meets on the next apply

- `test:lint:cycles` is rewritten (the lint `package.json` check is CONTAINS) and `.dpdm/grade.cycles.cjs` lands
- a repo halted on dep cycles goes green; the output lists them, e.g. on a fresh rds service (the file-by-file loop under each ehmpathy package cut here for length):

```
🐢 righteous, with a note for upstream

🔁 test:lint:cycles
   ├─ src: 0 cycles
   ├─ deps: 2 cycles, not graded
   │  ├─ inherits@2.0.4 · isaacs/inherits · 1 cycle
   │  └─ bottleneck@2.19.5 · SGrondin/bottleneck · 1 cycle
   └─ upstream: 5 cycles in ehmpathy packages, not graded, cure them there
      ├─ domain-objects@0.31.9 · ehmpathy/domain-objects · 2 cycles
      ├─ helpful-errors@1.5.3 · ehmpathy/helpful-errors · 1 cycle
      └─ with-simple-cache@0.15.3 · ehmpathy/with-simple-cache · 2 cycles
```

- a `.dpdmrc.yaml` exclude entry for a dependency cycle is no longer owed; drop it. a `node_modules` entry is still refused: the walk must reach deps, else ehmpathy cycles go unnamed
- the `declapract.upgrade` stone 3.1 guard still calls dep cycles a blocker until its reseed lands (ehmpathy/rhachet-roles-ehmpathy#1553)
- a partial apply (new command, grader absent) stops before dpdm walks: `✋ ConstraintError: .dpdm/grade.cycles.cjs is absent`, `fix: run npx declapract apply`, exit 2
- an ehmpathy package whose `package.json` lacks `repository` at github `ehmpathy/*` is listed under deps as `repo unknown`: visible, not named per cycle

## proof

- `grade.cycles.cjs.declapract.integration.test.ts`: own, third-party, ehmpathy, cross-package spans, absent `repository`, rotation, and each unreadable report
- `grade.cycles.cjs.apply.declapract.integration.test.ts`: the upgrade via `executeApply` writes the grader byte-equal to the template and rewrites the command; `.dpdmrc.yaml` is untouched; a second apply changes zero bytes
- `lint-cycles-command`: a partial apply exits 2 before dpdm walks; the report path is ignored under the git practice's `.gitignore`
- `pg-pool-patch` case6, a real pnpm install: the pg ↔ pg-pool dep cycle now passes, listed under deps ([t1]); an own-source loop still fails ([t2]); a dpdm failure with a stale clean report left behind stays red ([t3]). with the old command restored, [t1] goes red
- `typecheckBestPracticeTemplates`: `lambda-service`, `-with-rds`, `-with-dynamodb` keep their dep-cycle list, status 1 → 0
- `rhx declapract.walk --usecase lambda-service-with-rds`: every gated step exits as owed; the dep cycles pass, and an own cycle and a partial apply each refuse with exit 2

## also in this pr, outside the lint change

- `test-fns.temp.free` skill and test-fns autoprune in the three jest configs: the integration suites here wrote `/tmp/test-fns` dirs that were never freed, and filled a shared box's disk; autoprune frees them at suite end, the skill frees a worktree's dir by hand
- `declapract.walk` skill: removes its consumer repo on exit (`--keep` to retain one), gates the own-cycle and partial-apply refusals on exit 2, and names the fix for each bad input; its refusals and help are snapped in `repoSkills` case10
- rhachet and role bumps, `declapract` 0.13.27: `npm run upgrade:rhachet`, which the review guards ran under
- root `.husky/check.lockfile.sh` pnpm line: the husky practice applied to this repo

## fulcrums for the commander to rule

each is a clean rework unless marked dirty. records: `.behavior/v2026_11_28.fix-dep-cycle-check-scope/.fulcrums/`.

- **F4 — an own-source cycle exits 2 (`ConstraintError`), not dpdm's old 1.** the approved vision names exit 2. a peer reviewer reads "fails … as today" to bind the code to 1. with 1, an own cycle and a grader crash share one code. a switch to 1 is one line
- **F18 — is a generated file in `src/` in the cycle check's scope?** on svc-jobs (ahbode/svc-jobs#223) this pr clears 82 of 186 cycles; the other 104 run through `src/access/daos/.generated/queryFunctions.ts`.
  - (a) in scope: those loops fail the gate; the cure is ehmpathy/sql-code-generator#98 and ehmpathy/sql-dao-generator#64, then a regenerate. svc-jobs stays red until both release
  - (b) carve out by path: a loop that touches a declared generated glob lists under `upstream`, named with its generator, not graded. svc-jobs goes green now
  - (c) a per-repo `.dpdmrc.yaml` exclude: refused, the shape `rule.forbid.dpdm-exclude-change` forbids
  - **lean: (a), 75%.** the file is committed in `src/`, built and loaded in the repo's own process, so it is own source, and the wish keeps own source graded "as today". it is also a hub that imports every query: a carve-out of each loop that touches it would exempt hand-written data-layer loops too. if the unblock outweighs that, the narrow (b) carves out only loops whose own members are all generated files. clean rework either way
- **F3 — the output shape.** third-party cycles print one count line per package. ehmpathy cycles print file by file, each once, under its lead package, with `· also in:` for the others
- **F7 (dirty) — the pg-pool patch stays in this release.** it now buys a clean report, no longer a green gate. its retirement is a followup
- **F16 (dirty) — the contract "a dep cycle fails the gate" is retired, not relaxed.** taken via the vision's approval. the old exit-1 tests on dep cycles flip to exit 0 on purpose
- **F17 — tests on a real install's raw dpdm output pin which files form a loop, never its order or blank lines.** dpdm's loop start shifts run to run. the grader suite snaps the exact layout

## pushback footnote

- dep cycles fail the lint gate, prod deps included — `rhachet-roles-ehmpathy` `rule.forbid.dpdm-exclude-change.md` and the `.dpdmrc.yaml` template comment — overturned by: 5 repos halted at stone 3.1 on 15+ dep cycles (svc-clients 8, svc-app-usage-events 7, plus app-hometools-native, app-marketplace-web pr 439, rhachet), 0 curable in any of them; the consumer installs the dep, cycle and all, whether or not this repo's gate is red; and node's commonjs loader hands back an unfinished `exports` copy on a cycle rather than a crash (nodejs.org/api/modules.html#cycles)
