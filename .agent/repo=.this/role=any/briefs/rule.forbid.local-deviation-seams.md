# rule.forbid.local-deviation-seams

## .what

never add a practice seam whose only job is to keep a repo's own deviation from the template alive
across an upgrade. a seam = a hook the template runs but a repo fills: an optional file the template
`require`s (`jest.integration.excludes.ts`, `jest.integration.prepare.repo.ts`), an `--if-present`
command slot (`prepare:ci`, `test:acceptance:prepare`), an optional workflow input no practice caller
passes, or a check that refuses to overwrite what a repo added.

when an upgrade drops what a repo added, the overwrite is the feature. the answer is one of two:

1. **generalize** — find the need the repo had, and solve it once in the practice, for every repo
2. **reject** — show the repo's variant is an antipattern, name the general solution it should use,
   and say so in the issue

## .why

- declapract exists to standardize projects. a seam per deviation turns each template into a
  plugin host, and every repo drifts back to its own shape behind it
- the overwrite is the pressure that forces a repo to either generalize its requirement into a
  solution useful to all projects, or to see its ad hoc variant as the antipattern it is
- a seam freezes the deviation: no one revisits a need that no longer hurts
- each seam is a contract the practice must keep forever (a file shape, a command name, an input),
  for a need one repo had once

## .the test

for a proposed seam, ask: **would every repo that adopts this practice want this hook filled?**

- yes → it is not a deviation; build the behavior into the template itself, unconditionally
- no, only the repo that asked → forbidden. generalize the need, or name the antipattern

## .examples

| the deviation | 👎 seam | 👍 general answer |
|---|---|---|
| a brain-graded suite ci should not run as integration (#829) | `jest.integration.excludes.ts` | the evaluation lane, `test:evaluation`, outside the integration glob |
| a live-api suite ci has no credential for (#829) | an exclude | declare the key in `.agent/keyrack.yml`; the firewall hands it to ci |
| a test shells out to `rg` or `pnpm` (#829) | a `prepare:ci` step | a devDependency, so install provisions it (`rule.forbid.bare-host-deps`) |
| puppeteer's chromium before acceptance (#849) | `test:acceptance:prepare` | allow its build in `pnpm-workspace.yaml`, so install fetches it |
| a repo's own db wake in `globalSetup` (#821) | a refusal + `jest.integration.prepare.repo.ts` | `start:livedb:prep` on ci, `useWakeOfLivedb` locally |
| a consumer caller that installs another ref (#822) | an optional `ref` input on `.install.yml` | the run's own ref: a deploy runs on its tag |

## .scope

- covers: every best-practice template and every `check`/`fix` in this repo
- does NOT cover: a migration fix over code the repo wrote (a move, a rename); it still never drops
  that code (`define.invariant.a-fix-never-drops-repo-owned-content`)
- does NOT cover: a hook every adopter fills by construction (`start:testdb`, `start:livedb:prep`
  where the practice that declares the command ships it)

## .enforcement

- a seam whose only filler is one repo's deviation = **blocker**
- a check that refuses to overwrite a template-owned file because a repo edited it = **blocker**
- an issue that asked for a seam, closed with no general solution and no antipattern note = **blocker**

## .see also

- `rule.require.entool-requests-as-practices.md` — a request lands in the practice that owns it
- `rule.forbid.special-case-fixes.md` — the same stance for fixes
- `define.invariant.a-fix-never-drops-repo-owned-content.md` — the migration boundary
