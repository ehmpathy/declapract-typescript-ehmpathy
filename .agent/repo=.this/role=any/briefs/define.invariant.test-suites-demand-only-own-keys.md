---
name: define.invariant.test-suites-demand-only-own-keys
description: a strict test boot refuses only on a key the repo itself declares; a role key it extends from another package never refuses, and is still injected when granted
type: invariant
---

# define.invariant.test-suites-demand-only-own-keys

## .what

under strict mode, the shipped `useKeyrack` refuses a test boot exactly when a key the repo itself declares for the run's access is not granted (and not waived by its `is-optional-if-has`). a key that only a role manifest from another package declares never refuses the boot. each granted key, own or role, still lands in `process.env`.

own = declared under `env.all` or `env.<access>` in `.agent/keyrack.yml`, or in a manifest it extends from its own `.agent/repo=.this/` tree (recursively), in any entry shape keyrack reads.

## .kind

**nurture** — a choice of who promises what. a repo's own manifests list the keys its code reads; a role manifest lists the keys an agent reads when it acts. a strict gate over both conflated two owners; we chose to gate the owner whose tests run.

## .amends

the #611/#612 promise (an aws repo sources keyrack strict, so an absent credential fails loud) narrows from the merged manifest to the repo's own keys. its intent stands: an absent own credential still fails loud. strict over role keys is what refused boots on `OPENROUTER_API_KEY`, which no test reads. an aws repo whose manifest declares no own key sources lenient only.

## .invariant

```
strict ∧ key ∈ own(access) ∧ ¬granted(key) ∧ ¬waived(key)  ⟺  the boot refuses, named, exit 2
key ∈ role(access) \ own(access)                            ⟹  the boot never refuses on key
granted(key)                                                ⟹  key ∈ process.env
```

boundary cases:
- a key in both own and role → own: strict
- an own extend spelled `./.agent/repo=.this/x` → own; `.agent/repo=.this/../repo=<pkg>/x` → role
- an env section keyrack reads as no list → declares no key, for keyrack and the gate alike
- lenient mode → the boot never refuses on a key. a keyrack that cannot answer (its cli fails to spawn, or replies with no json, as on a host that never ran `keyrack init`) still ends the boot, in either mode, as before
- an own key declared only at a reach → refused when absent, exactly as the prior bulk strict source refused it

## .assumptions it leans on

each assumption is reviewed on every rhachet bump, and by 2027-05-28 at latest.

| assumption | evidence | on a break |
|---|---|---|
| rhachet's keyed strict source honors `is-optional-if-has` per key | `sourceAllKeysIntoEnv` filters by `decideIsKeyStrictlyRequired` for keyed and bulk calls alike; real-keyrack case1 / case3 | a waived own key refuses: surfaced at once, red in case1 |
| a waiver key absent from the run's env section is read from `env.all` | rhachet's grant falls back to `env.all`; real-keyrack case1 (waiver granted) / case3 (waiver absent) | a waived key refuses, or an unwaived one passes: red in case1 or case3 |
| rhachet's strict refusal ends the process on the first not-granted key | `sourceAllKeysIntoEnv` calls `process.exit(2)`; real-keyrack case7 snaps one key per run | rhachet names more keys per run: case7's snapshot goes red, the doc updates |
| rhachet reads the four entry shapes the gate reads, with the same key name | `parseKeyEntry` in rhachet's `hydrateKeyrackRepoManifest`; real-keyrack case12 compares the gate's key list to the keys rhachet's public bulk strict source refuses on | rhachet reads a shape another way: case12 goes red on the bump |
| the lenient bulk source hydrates the whole extends chain, and refuses a bad chain, before any keyed call | the boot calls it first; rhachet's hydrate shares one `visited` set and refuses a revisit | a bad chain reaches the gate: the gate refuses it itself (absent file, cycle, bad yaml), named, so the boot still fails loud |
| rhachet reads the manifest from `process.cwd()`, the root the gate reads | rhachet's manifest load; the boot's `cwd` defaults to `process.cwd()` | the gate and keyrack read two roots: the real-keyrack cases run each child from its repo root and go red |
| `repo=.this` names the repo's own tree | the extends convention every role manifest follows | a repo keeps own keys elsewhere: those keys go lenient; the gate needs a new prefix |

## .why

a role a repo extends for its agents (a reviewer brain, a dispatcher token) is not a key the repo's tests read. when strict covered the merged manifest, an absent `OPENROUTER_API_KEY` halted every test boot of a repo that never reads it, and the only escape (`mode: 'lenient'`) dropped the gate on the keys the tests do read.

## .scope

- covers: the strict boot of `jest.*.prepare.ts` via the shipped `useKeyrack`, for any access.
- does NOT cover: an agent's own key reads when it acts (rhachet's concern), or ci, where `useKeyrack` skips.

## .the counter-argument

*"a strict boot should prove every key the repo might ever need, roles included."* a role key is read by an agent, on its own run, with its own refusal; a test boot that demands it fails for a reason the test never reaches.

## .what would overturn it

- rhachet ships a source option that is strict over own keys only → the gate moves into rhachet, and this invariant becomes rhachet's. the template's own manifest read (the extends walk, the cycle refusal, the entry parse that mirrors rhachet's) is then deleted, not kept beside the option: it is an interim second reader of a shape rhachet owns.
- a repo's tests start to read a role key → that key belongs in the repo's own manifest, not the role's.

## .enforcement

- a strict boot that refuses on a role-only key = **blocker**
- a strict boot that passes with an own key absent and unwaived = **blocker**
- a role key stays injected into `process.env` when granted: that injection is rhachet's bulk source, unchanged by the gate; proven here only for an `os.envvar` grant (case13 [t1]), never for a vault grant
- proven in `src/practices/tests-node/useKeyrack-own-key-gate.declapract.integration.test.ts` (real keyrack) and `src/practices/tests-node/best-practice/src/infra/useKeyrack.prep.ts.declapract.test.ts` (calls)
