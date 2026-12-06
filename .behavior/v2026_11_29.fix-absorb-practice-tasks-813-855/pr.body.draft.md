> 🗺️ **review the triage first:** [every task #813–#855, fixed or left open with its reason and fast follow](https://github.com/ehmpathy/declapract-typescript-ehmpathy/blob/beav/fix-absorb-practice-tasks-813-855-with-855/.behavior/v2026_11_29.fix-absorb-practice-tasks-813-855/1.vision.yield.md#the-triage)

## the fix

every task #813–#855 is fixed in this tree or left open with a one-line reason. the fixes a next upgrade would trip on land first:

- **a repo's suites demand only its own keys** — `useKeyrack` no longer halts an integration or acceptance run for an agent-role key no test reads, so a repo with no brain test runs with no brain key; a key the repo declares stays strict (#855 #850). these are the `fix-test-suites-demand-unread-keys` tree's own commits, carried here by cutover with credit
- **an upgrade keeps what the repo added** — repo-local integration excludes, a repo's own globalSetup, runner steps, and acceptance pre-steps each get a seam the practice runs and never writes (`jest.integration.excludes.ts`, `jest.integration.prepare.repo.ts`, `prepare:ci`, `test:acceptance:prepare`), named in the tests-any readme; a consumer `globalSetup`, literal or computed, is refused by name instead of a silent drop (#821 #822 #829 #849)
- **a public package stays public and ships** — `private` is backfilled `true` only for a `cicd-service` repo with no public sign; any other repo, a public sign included, is flagged for a manual fix whose readme names both values. no practice writes `false` (#814 #817, per `rule.forbid.fail-open-publicity`). a scoped name stays; a private package's tag skips publish, green (#814 #815 #817 #823)
- **ci answers fast and converges** — each test job caps at 7 min; a shard pattern that matches no test fails `enshard` by name, from one `jest --listTests`; a declastruct apply replans and applies only what the gate showed, action included, so a failed-only rerun after a partial write converges and a reviewed update that returns as a destroy halts (#831 #833 #842)
- **the timestamp refusal is qualified and names the next move** that fits the file, printed once (#836 #844); the secrets hook reads binary blobs (#819)
- **a `.tsx` repo upgrades whole** — the source fixers reach `.tsx`, `simple-type-guards` imports move to `type-fns`, the domain-dir barrel and `'..'` gaps close, unit suites match `*.test.tsx` (#848)
- small fixes: #818 #824 #825 #826 #830 #847 #851 #853; #834 gets a clamp on the #528 fix

each fix names its issue in a test. no practice is narrowed.

## the 7-min cap, and the one lane near it

rhachet-roles-ehmpathy's one dynamic acceptance shard ran 6m36s in its latest green run (46261758546), 24 s under the cap. on variance it goes red after the upgrade; the cure is one number, `dynamic.shards: 2` in its `jest.acceptance.shards.jsonc`. a job that cannot answer in 7 min splits into shards or lanes, never a higher cap.

## proof

local, before push: types, lint, format pass · unit `--thorough` 1560/1560 (163 suites) · integration 1825/1825 over the 91 suites changed since main · acceptance `repoSkills` 236/236. ci on this pr runs every suite and is the gate of record

## left open, and the fast follows


- #816 — the cure lives in declapract's CONTAINS json fix, which writes the raw template value for any absent key; reseeded there as ehmpathy/declapract#118, then a floor bump here
- #848 items 6, 8, 9 — a web-app use case and a base `@types/*` hoist are a new surface, and the depcheck bump is unverified; one radio task, with the measure first
- #837 #838 #840 #841 — the fix is in sdk-environment's github release v0.1.6, but npm ends at 0.1.5 until sdk-environment#24 lands; the floor bump in `environments` and `logs` follows it
- #844 item 2 — the shadow it reports needs a real pnpm 10 install to confirm, and the one in-repo read points against it; the install read comes first, then the move or a close
- #855, the interim manifest read — the `useKeyrack` template reads the repo's own `.agent/keyrack.yml` to gate own keys alone, a second reader of a shape rhachet owns; the cure is a rhachet source option strict over own keys, then this read is deleted
- #855, the template's surface — `useKeyrack.ts` exports eight procedures from one shipped template; a split into one module per procedure is its own change, since each new template file lands in every consumer
- the one-line comment per issue — no paved path posts an issue comment; the triage above is each sender's receipt until a `git.issue.comment` skill lands, reseeded to the mechanic role
- #846 — owned by #803
- #832 #854 #830 item 2 — owned by #861

## pushback footnote

- an absent `private` backfills `true` — `provision-github/bad-practices/implicit-package-privacy` — overturned by three public packages set private in three days (as-command, emoji-space-shim, iso-price), each of which blocks `npm publish` (#814 #817)
- the timestamp refusal rides stdout and stderr — #836, from rhachet-roles-ehmpathy#1021 — overturned by git's `hook.h`: `RUN_HOOKS_OPT_INIT` sets `.stdout_to_stderr = 1` for every hook but pre-push, so under `git commit` each halt would print twice
- templates overwrite `testMatch`, `test:acceptance`, and the shard job steps whole — `tests-node`, `tests-any`, `cicd-common` — overturned by four drops that each went red only on ci, in rhachet-roles-ehmpathy#1388 and app-marketplace-web#439 (#829 #849)
