# F18 — the src-alias and oldest-dir fixers move to the AST reader as their own change

## .the fork
the i008 arch-defects review (item 2) found four text lexers beside the AST specifier reader: the bare-barrel pass of old-import-paths, `asSourceWithSrcAliasRepointed` with its check twin `isSourceWithSrcAliasKept` (typescript-any `src-alias-kept`), and the `directory-structure-src` fixer for the oldest domain dir (`/domainObjects` stripped over the whole file).
- (a) move all four onto `asModuleSpecifiersReplaced` now
- (b) move the one this absorb owns (old-import-paths, bare and slashed, one transform) now; the src-alias and oldest-dir fixers follow as their own change

## .taken
(b). old-import-paths is a fixer this absorb rewrote, so its bare-barrel pass joins the AST reader in this round: one transform per specifier, the `MODULE_SPECIFIER_PATTERN` lexer and its order comment deleted. the src-alias and oldest-dir fixers predate this absorb and serve declarations no issue in this set names. each has its own tests that pin today's text behavior (the src-alias test reads a backtick template as a specifier, which the AST reader would not), so each move changes a contract its adopters see and needs its own clamp.

## .rework
clean: each fixer swaps its regex for an `asModuleSpecifiersReplaced` call with a per-specifier transform, gated by `isOwnModuleSpecifier`; no declaration path or name changes.

## .confidence
75%: a reader could weigh one reader across every fixer above a split release, since a comment or fixture string in an adopter repo is still rewritten by the two left

## .where
`src/utils/asSourceWithSrcAliasRepointed.ts`; `src/utils/isSourceWithSrcAliasKept.ts`; `src/practices/directory-structure-src/bad-practices/` the oldest-dir fixer; dream `.dream/v2026_12_03.followup.src-alias-and-oldest-dir-fixers-via-ast.md`

## .verdict
open
