# F1 — #816: the raw `@declapract{…}` cure lives in declapract

## .the fork
- fix here: a custom package.json fix in the rhachet practice that resolves each `check.minVersion('X')` to `X` before write
- fix at cause: declapract's CONTAINS json fix returns the raw desired value for an absent key (`declapract@0.13.27`, `fixMethods/fixContainsJSON…KeyValues.js:85-90`); it resolves the template only when the whole file is absent (`:61`, `:141-147`)

## .taken
fix at cause: a reseed task to ehmpathy/declapract, then a floor bump here once it ships. every CONTAINS package.json practice in this repo meets the same path, so a fix in the rhachet practice alone would leave the class open and fork the logic (`rule.forbid.special-case-fixes`).

## .rework
clean: one custom fix, if the commander prefers a stopgap here.

## .confidence
80%. low because adopters keep the defect until declapract releases.

## .where
`src/practices/rhachet/best-practice/package.json.declapract.ts:70`.

## .verdict
ruled 2026-11-30 by the director: the lean stands.
