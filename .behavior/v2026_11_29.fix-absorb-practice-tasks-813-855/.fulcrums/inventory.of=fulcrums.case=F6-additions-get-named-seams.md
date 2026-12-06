# F6 — each repo-local addition gets a seam the practice names

## .the fork
- per file, preserve whatever the repo added (a merge of the extant file into the template)
- per file, a named seam the practice owns and the repo fills: `jest.integration.excludes.ts`, `prepare:ci`, `test:acceptance:prepare`, an optional `ref` input; where no seam fits (`globalSetup`), the check refuses and names the file

## .taken
named seams. a merge that keeps arbitrary additions makes the template unenforceable, since any drift reads as an addition. a seam keeps the template whole and gives each addition one sanctioned home, and each `--if-present` hook is a no-op for a repo that defines none.

## .rework
clean: each seam is one line in one template.

## .confidence
80%.

## .where
`tests-node/best-practice/jest.integration.config.ts:35-47`, `cicd-common/best-practice/.github/workflows/.test.yml:154,253,334,434`, `tests-any/best-practice/package.json:16`, `cicd-common/best-practice/.github/workflows/.install.yml:3-17`.

## .verdict
reversed by the commander on #904: no seam keeps a repo's deviation. the seams, the `globalSetup` refusal, and the `.install.yml` `ref` input are ripped out; each issue gets a general home or an antipattern note. enruled as `rule.forbid.local-deviation-seams`.
