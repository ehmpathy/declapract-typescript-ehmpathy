# F3 — #848 items 6, 9: a web-app use case and a base hoist wait

## .the fork
- add an `app-nextjs` use case to `src/useCases.yml` now, plus a base `public-hoist-pattern[]=@types/*`
- fix the six defects that bite any repo with `.tsx` or the `domain-objects` bump now (items 1–5, 7); leave the use case and the hoist open

## .taken
the six defects now. a use case picks a practice set for a new kind of repo, and a base hoist changes `.npmrc` for every adopter; each needs a react repo to clamp against. that is a surface, not a defect.

## .rework
clean: one use case entry and one branch in `defineExpectedNpmrcContents.ts`.

## .confidence
85%.

## .where
`src/useCases.yml`, `src/utils/defineExpectedNpmrcContents.ts:62,81`.

## .verdict
open.
