# F20 — an importer follows its file's move; a test that pinned a path the move removes is re-expected

## .the fork
the 5.3 mech-test-intent review (blockers 3, 4): three extant tests asserted an import stays as written after its old dir moves — `'../../constants'` from `domain/objects/nested/`, `'./objects/User'` from `domain/utils.ts`, and `'../domain'` from `src/domain.operations/quote/`. this pr changes each to the repointed path.
- (a) keep the old expectations, add the new behavior as separate tests
- (b) re-expect the old tests: each pinned an import that names a path the apply removes

## .taken
(b). the old and new expectations cannot both be true: the same fix, on the same input, returns one string. (a) would keep a red test, or keep a fix that leaves a broken import.
- `domain/constants.ts` lands at `domain.objects/constants.ts`, so a nested `'../../constants'` names `src/constants`, absent (#848.4, an issue in the absorb set the director ordered)
- `domain/utils.ts` and `domain/objects/User.ts` both land in `domain.objects/`, so `'./objects/User'` names an absent dir (#848.4)
- `src/domain.operations/quote/domain/` is a nested old dir; the domain mover (`src/**/domain/**`) moves it, so `'../domain'` names a dir the apply empties (i010)
the invariant each new test cites: **after an apply, every relative import names a module that exists.** the cross-seam proof is `directory-structure-src/.declapract.integration.test.ts` [case6], which runs the real apply and reads each importer.

## .rework
clean: each change is one expected string in one test; no contract beyond the fix's output.

## .confidence
90%: the old expectations named paths that do not exist after the apply; the only open read is whether a human wants them kept as documented history, which a red test cannot carry

## .where
`src/practices/directory-structure-src/bad-practices/domain-dir/src/**/domain/**/*.declapract.test.ts`; `src/practices/directory-structure-src/bad-practices/old-import-paths/src/**/*.ts.declapract.test.ts`; `src/utils/genOldImportPathsDeclaration.ts`

## .verdict
open
