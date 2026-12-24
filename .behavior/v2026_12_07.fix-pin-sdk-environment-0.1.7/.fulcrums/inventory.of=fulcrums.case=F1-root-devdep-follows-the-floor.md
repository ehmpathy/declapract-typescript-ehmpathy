# F1 — the root devDep sdk-environment bumps with the floor

## .the fork

- **A**: bump only the two practice declarers. the root devDep stays at `0.1.5`
- **B**: also bump the root devDep (`package.json:94`) to `0.1.7`, with the lockfile

## .taken: B

- #838 and #841, which this pr closes as duplicates, name this repo's own dependency: #838 says
  *"declapract-typescript-ehmpathy depends on the newest sdk-environment release"*, and #841 says
  *"pin declapract-typescript-ehmpathy to its newest release"*. to close them as delivered, the
  root dep must move too
- `livedb-wake-prepare.declapract.integration.test.ts:156` resolves the real sdk-environment to
  prove the template's config derivation. on `0.1.5`, it proves a release the floor now forbids
- safe: `0.1.5` and `0.1.7` declare identical deps, peers, and engines

## .rework: clean

- revert one line in `package.json` and the lockfile. no caller depends on it

## .confidence: 97%

- first set at 90%, since the wish lists only practices. the duplicate issues' own words lift it:
  the asks the pr closes include the root dep

## .where

- vision `.the solution`, and the execution stone

## .verdict

- answered by #838 + #841. the commander confirms at pr review
