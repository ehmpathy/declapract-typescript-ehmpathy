# F17 — the deprecated-dir move rules unify into one table as their own change

## .the fork
the i006 arch-defects review (item 7) found the old-dir move rules in four readers: `asPathMoved` (domain-dir), `asOldDirSpecifierRepointed`, `asBareDeprecatedDirSpecifierReplacement`, and `isDeferredToDeprecatedDirMove`.
- (a) lift them into one `DEPRECATED_DIR_MOVES` table now, with `asPathMoved` and `asSpecifierMoved` read from it
- (b) leave the four readers as found this release; this round adds no fifth reader of the table, and the unify ships as its own change

## .taken
(b). three of the four readers predate this absorb and serve declarations this set does not touch (the `directory-structure-src` moves of `data/`, `logic/`, `services/`, `__nonpublished_modules__/`, and the oldest domain dirs). the rules differ in kind, not only in entries: a path move rewrites a file's location, a specifier move rewrites a relative or aliased import, and the bare-barrel reader works from the importer's own path. a unify must keep each reader's tests green across every old dir, which is a refactor of its own. the collision guard (item 1) and the AST reader (item 2) each call `asPathMoved` or `asModuleSpecifiersReplaced`, never a new copy of a move rule, so this round adds no fifth reader.

## .rework
clean: the table is a new util; each reader swaps its inline rules for a lookup, with its extant tests as the clamp. no declaration's check or fix changes its contract.

## .confidence
80%: a reader could claim that the absorb should leave the move rules in one place, since it touched two of the readers

## .where
`src/practices/directory-structure-src/bad-practices/domain-dir/src/**/domain/**/*.declapract.ts`; `src/utils/genOldImportPathsDeclaration.ts`; `src/utils/asBareDeprecatedDirSpecifierReplacement.ts`; `src/utils/isDeferredToDeprecatedDirMove.ts`; dream `.dream/v2026_12_03.followup.deprecated-dir-moves-table.md`

## .verdict
open
