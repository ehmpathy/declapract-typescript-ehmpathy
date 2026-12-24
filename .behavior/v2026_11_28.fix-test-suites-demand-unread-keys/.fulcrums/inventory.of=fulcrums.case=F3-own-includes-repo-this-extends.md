# F3: own = root sections + `repo=.this` extends; every other-package extend is not-own

## .the fork
- (a) origin rule: a key is own only if the repo's `.agent/keyrack.yml` lists it in its own `env.all` / `env.<env>`; any extended manifest is not-own
- (b) role-path rule: an extend whose path matches `.agent/repo=*/role=*/keyrack.yml` is not-own; any other extend counts as own
- (c) owner rule: own = root sections + any extend under `.agent/repo=.this/`; an extend under `.agent/repo=<pkg>/` (another package's role) is not-own

## .taken
(c). a scan of 53 `ehmpathy/*` manifests found one repo-local extend: `ehmpathy/rhachet` extends `.agent/repo=.this/role=test/keyrack.yml`, which lists `OPENAI_API_KEY`, `XAI_API_KEY`, `ANTHROPIC_API_KEY` for its own tests. (a) would make those lenient and break outcome 2; (b) would too, since `repo=.this/role=test` matches the role path. (c) draws the line at the owner: `repo=.this` is the repo itself.

## .rework
clean: the own-key transformer's extend filter is one predicate; no caller changes.

## .confidence
92%. a repo could hand-write a shared manifest outside `.agent/repo=.this/` and extend it; under (c) its keys go lenient. none across 53 `ehmpathy/*` and 15 `ahbode/*` manifests.

## .where
`getAllOwnKeyrackKeys`, inside `src/practices/tests-node/best-practice/src/.test/useKeyrack.ts`

## .verdict
ruled: stands — the director approved the vision with F1, F2, F3 as guessed (seed S1). revised from (a) to (c) on the rhachet counterexample.
