# F19 — importers of a refused twin move wait on the shared move reader

## .the fork
the i009 arch-defects review (item 2): the domain-dir guard leaves a twin pair (`domain/Wave.ts`, `domain/objects/Wave.ts`, or an outer barrel with its own export beside the inner one) as found, while old-import-paths, a peer declaration, repoints every importer of the pair onto `domain.objects/…`, a path no file lands on until a human merges the twins.
- (a) now: lift the domain move rules (the twin group, the barrel merge, the collision read) out of the domain-dir declaration into one reader both declarations call, so old-import-paths defers an importer of a refused move as `isDeferredToDeprecatedDirMove` defers a moved file
- (b) this release: the pair is flagged `[FIX_MANUAL]` on the plan before the first apply, and the broken importer fails the adopter's build at once; the shared reader ships with the F17 move table

## .taken
(b). the shared reader is the F17 move table plus the barrel merge dream (`domain-dir-barrel-merge-as-a-pure-transformer`): one module that answers "does this path move, and to where" for every reader. to lift it now moves most of the domain-dir declaration into `src/utils/` and gives old-import-paths a disk read per specifier, a refactor of two declarations at once. the failure it leaves is loud and points at the same pair the plan already names: the adopter merges the twins (the act the plan asks for), and the importers find their module again. before this absorb the same pair lost a file in silence.

the file side of the same fork (i011 review, item 3): `isDeferredToDeprecatedDirMove` defers on where a file sits, not on whether its move applies, so a refused file stays under its old dir and `old-import-paths`, `relative-imports`, and `src-alias-kept` defer on it every pass. its own imports are never rewritten; only its move is flagged. the shared reader exposes one fact, `isMoveApplicable`, that the defer predicate, the importer gate, and the mover guard all read.

## .rework
clean: old-import-paths gains one gate (`isMoveRefused` over the repointed target) once the shared reader exists; no importer contract changes.

## .confidence
70%: a reader could weigh a repo that builds between the plan and the merge above a smaller pr; the window is the time to merge one twin pair

## .where
`src/practices/directory-structure-src/bad-practices/domain-dir/src/**/domain/**/*.declapract.ts` (`isMoveOntoOtherFile`); `src/utils/genOldImportPathsDeclaration.ts`; fulcrum F17; dreams `.dream/v2026_12_03.followup.deprecated-dir-moves-table.md` and `.dream/v2026_12_03.followup.domain-dir-barrel-merge-as-a-pure-transformer.md`, the first amended with this gate

## .verdict
open
