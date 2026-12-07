# rule.forbid.test-assets-in-src

## .what

a **prod path** under `src/` — `src/utils/`, `src/logic/`, any non-dot path the build bundles — is
reserved for **prod assets**: the code the built artifact ships and runs. a **test-only asset** —
code imported solely by a jest env, a jest globalSetup, or a test file, and never by the artifact —
must NOT live in a prod path under `src/`. it lives at `src/.test/assets/` — a dot-dir **inside** `src/`,
excluded from the tsconfig / jest src globs by its dot prefix.

every test asset stays under `src/`. the one exception is `blackbox/` — the acceptance blackbox
suite, which sits outside `src/` by design. a repo-root `.test/` dir, or any test asset placed
outside `src/` (blackbox excepted), is forbidden.

test-only assets this rule governs: a keyrack-source util only the jest env imports, an aws-credential export shim, an
livedb-wake setup, a testdb preflight probe — anything a `jest.*.env.ts` / `jest.*.prepare.ts` /
`*.test.ts` imports and the lambda handler does not.

## .why

- **a prod path under `src/` is the artifact's own tree.** what sits there is bundled, deployed, and
  executed in prod. a test-only asset there is dead weight the artifact ships and never calls — and
  it reads to every future maintainer as prod code, so they wire it into prod by mistake.
- **`src/.test/assets/` keeps the asset inside `src/`, so locality holds; the dot prefix keeps it out of
  the build.** it is test-scoped by exclusion, not by exile to the repo root — so a reader finds the
  test asset beside the code it exercises, and the bundler never ships it.
- **no test asset belongs outside `src/` except in `blackbox/`.** a repo-root `.test/`, or a test
  asset dropped anywhere but `src/`, scatters the test surface across two trees. keep it one, under
  `src/`. `blackbox/` is the sole exception — the acceptance suite that runs against the built
  artifact from outside.
- **a test asset in a prod path invites a prod dependency on test-only code.** once it sits beside
  prod utils, a prod path can import it, and now the artifact carries a keyrack/aws-cred shim it
  should never touch.

## .the test

> **who imports this — the artifact, or the test harness?**

- the artifact (a handler, a domain.operation, a contract) → prod asset → a prod path under `src/`
- only a `jest.*.env.ts` / `jest.*.prepare.ts` / `*.test.ts` → **test asset → `src/.test/assets/`**
  (never a prod path, never outside `src/` — `blackbox/` excepted)
- the test harness **and** a local tool a human runs (`provision/schema/connection.config.js`, an
  operator command under `src/contract/commands/`), never the artifact → **local-only util** → see
  `.the third class`

## .the third class — a local-only util

a util that the jest harness and a human's local tools both import, and the deployed artifact never
does, is neither a prod asset nor a test asset. `useKeyrack` is the case: the jest prepares source
creds with it, and so do the schema connection config and each operator command.

- it can not live at `src/.test/assets/`: an operator command is a non-dot `src/**` path, and the
  last enforcement line below forbids it to import a test asset
- so it lives at a prod path, `src/infra/useKeyrack.prep.ts` (an infra boundary: it reaches keyrack
  and the aws cli), under two guards that cover what this rule protects:
  - its `.prep.ts` suffix: `tsconfig.build.json` excludes every `**/*.prep.ts` the way it excludes
    `**/*.test.ts`, so the build drops it with no per-file line
  - its header names it local-only, so no reader takes it for prod code
- the exclude drops a root; a built file that imports the util still compiles it in. the review of
  that import is a reader's, until a lint rule on deployed code lands (the open dream
  `forbid-usekeyrack-from-deployed-handlers`)
- the test does not change: ask who imports it. the artifact, ever → it is a prod asset, and a
  local-only util it must not be

## .where a test asset goes instead

- `src/.test/assets/` — a dot-dir **inside** `src/`, excluded from the tsconfig / jest src globs
- **never** a prod path under `src/` (`src/utils/`, `src/logic/`, …)
- **never** a repo-root `.test/` dir, and **never** a test asset outside `src/`
- the one test surface that sits outside `src/`: `blackbox/`, the acceptance suite

## .examples

### 👎 bad — a test-only util in a prod path

```
best-practice/src/utils/useWakeOfLivedb.ts   # imported ONLY by jest.acceptance.prepare.ts
best-practice/src/utils/probeTestDb.ts       # imported ONLY by jest.integration.env.db.ts
```

each ships in the artifact, runs never, and reads as prod code.

### 👎 bad — a test asset exiled to the repo root

```
best-practice/.test/useKeyrack.ts            # outside src/ — the test surface splits in two
```

### 👍 good — under `src/.test/assets/`, beside the code it exercises

```
best-practice/jest.acceptance.env.ts
best-practice/src/.test/assets/useWakeOfLivedb.ts   # only the jest prepare imports it
best-practice/src/.test/assets/probeTestDb.ts
```

### 👍 good — a local-only util at a prod path, excluded from the build by its suffix

```
best-practice/src/infra/useKeyrack.prep.ts   # jest prepares, connection config, and commands import it
best-practice/tsconfig.build.json            # "exclude": [..., "**/*.test.ts", "**/*.prep.ts"]
```

### 👎 bad — a local-only util excluded by its own path

```
best-practice/tsconfig.build.json       # "exclude": [..., "src/utils/useKeyrack.ts"]
```

a per-file exclude must be added for each new local-only util, and is forgotten. the suffix covers
the whole class.

### the precedent to look at, never conform to

a peer repo may place a util at `src/utils/` that only its jest env imports. that is the mis-file
this rule forbids: the test is who imports it, never what it is called or where a peer put it.

## .enforcement

- a prod path under `src/` (`src/utils/`, `src/logic/`, …) that holds a module imported solely by
  test code (a jest env, a jest globalSetup, or a `*.test.ts`) = **blocker** (relocate to `src/.test/assets/`)
- a repo-root `.test/` dir, or a test asset placed outside `src/` (blackbox excepted) = **blocker**
  (relocate to `src/.test/assets/`)
- a prod path (`src/**`, non-dot) that imports a test-only asset = **blocker** (the dependency the
  mis-file invites)
- a local-only util at a prod path with no `.prep.ts` suffix = **blocker** (it ships in the
  artifact); a per-file `tsconfig.build.json` exclude in place of the suffix = **nitpick**
- a local-only util that the artifact imports = **blocker**, found by review (it is a prod asset; it
  must not import local-only machinery such as keyrack)

## .see also

- `rule.forbid.test-assets-dunder` (ehmpathy/mechanic) — the `.test/assets/` home, and the
  `__test_assets__` name it forbids
- `rule.forbid.copium` — a prod path that imports test machinery to cope with a test need
- `rule.prefer.dot-dirs` (ehmpathy/mechanic) — why a `.test/` dot-dir is the test-scoped home
- `rule.require.hermetic-tests` (ehmpathy/mechanic) — the broader test-isolation principle
- `domain.terms/term=fixture._.choice._.md` — a fixture is a test input, free to hold what a
  template must never hold
