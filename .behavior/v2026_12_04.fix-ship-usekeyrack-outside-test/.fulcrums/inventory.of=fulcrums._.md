# inventory.of=fulcrums

| case | title | rework | status | confidence |
|---|---|---|---|---|
| F1 | `useKeyrack` ships at `src/utils/useKeyrack.ts` | clean | overruled by the commander: ships at `src/infra/useKeyrack.prep.ts` | 88% |
| F2 | `src/.test/useKeyrack.ts` is removed, its imports repointed; no re-export left | clean | best-guessed | 80% |
| F3 | a bare `useKeyrack()` keeps the practice default `ACCESS ?? 'test'` | clean | best-guessed | 75% |
| F4 | a hand copy converges even where it has a repo-owned fix | dirty | best-guessed | 70% |
| F5 | `tests-node` owns the file; `persist-with-rds` only calls it | clean | best-guessed | 90% |
| F6 | this fix absorbs #917: `ACCESS` is pinned on every path, `test` included | clean | best-guessed | 82% |
| F7 | the connection config calls `useKeyrack()` bare, and inherits the open strict-sweep defect (#938) | clean | best-guessed | 70% |
| F8 | `src/utils/useKeyrack.ts` stays out of `dist/` via one `tsconfig.build.json` exclude | clean | overruled by the commander: the build drops every `*.prep.ts` | 72% |
| F9 | a local-only util that tests, provision, and commands is a third class; `rule.forbid.test-assets-in-src` is amended to name it | clean | option b overruled by the commander: ships at `src/infra/useKeyrack.prep.ts` | 80% |
| F10 | the template body moves unchanged; concerns about its pre-extant code ride the rhachet generic `useKeyrack` | clean | best-guessed | 78% |
| F11 | the repoint reads `src/**/*.ts` importers only; 0 non-`.ts` importers surveyed | clean | best-guessed | 85% |
| F12 | the execution review lanes read no `.js`, `.json`, or `.yml`; two blockers that name such files are disputed with the files quoted | clean | best-guessed | 92% |
| F13 | each copy kind is clamped once, through apply; plan output and a prepare in every demo are not multiplied | clean | best-guessed | 78% |
| F14 | the import-position finder and the `src/infra/useKeyrack.prep` path literal stay local until a second caller needs them | clean | best-guessed | 82% |
| F16 | the two single-template integration clamps stay at the practice root, as the collocate rule's own caveat places an integration suffix | clean | best-guessed | 90% |
| F15 | the emitted cycle check skips `useKeyrack` by name in its glob; the move out of `.test/` had pulled its rhachet imports into every adopter's cycle scan | clean | overruled by the commander: the glob skips every `*.prep.ts` by suffix | 80% |
