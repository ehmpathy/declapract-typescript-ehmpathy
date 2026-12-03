# F15 — the addition guard covers the integration config this release; the rest of the rewritten templates follow

## .the fork
the level-3 review asked that no rewritten template drop a repo's inline edit in silence.
- (a) guard every rewritten template now: the integration, acceptance, and unit jest configs, `.test.yml` steps, and the tests-any `package.json` scripts, each against its own shipped-value history
- (b) guard the integration config whole now (ignore entries, `globalSetup`, `globalTeardown`, any key no template has set), and carry the rest as one followup, with the seam for each already shipped

## .taken
(b). every issue in this set that names a config drop names the integration config (#821, #829.1). each other template already has a seam a repo moves its edit into (`prepare:ci`, `test:acceptance:prepare`), named in case=1 and the tests-any readme. a shipped-value list read wrong halts every older repo on its first upgrade, so each list is walked from its template's git history and earns its own clamp; four lists at once multiply that risk.

## .rework
clean: the integration guard is `getAllRepoAdditions` behind one declaration; the next templates add a reader each and a declaration that spreads the same check + fix shape. no caller of the integration guard changes.

## .confidence
70%: a repo with an inline `.test.yml` step still loses it on its first upgrade, so a reader could weigh that loss above the halt risk of an unwalked list

## .where
`src/utils/genJestIntegrationConfigDeclaration.ts`; `src/utils/getAllForeignConfigKeys.ts`; `src/utils/getOneForeignGlobalTeardown.ts`; dream `.dream/v2026_12_03.followup.guard-repo-additions-in-every-rewritten-template.md`

## .verdict
open
