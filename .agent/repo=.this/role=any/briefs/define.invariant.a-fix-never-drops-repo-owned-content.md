---
name: define.invariant.a-fix-never-drops-repo-owned-content
description: a practice fix writes the template or moves the repo's content, but never deletes content the repo owns that the template lacks; where it cannot keep it, it leaves the file as found and the plan names it
type: invariant
---

# define.invariant.a-fix-never-drops-repo-owned-content

## .what

a practice `fix` may rewrite a file to its template, move content, or repoint a path. it never deletes content the repo added that the template does not carry. where a fix cannot keep that content, it returns the file as found, so declapract plans it as a manual fix, and the check's message names what would be lost.

## .kind

**nurture** — chosen after drops that each went red only on ci, in a consumer that could not see why: an integration exclude (#829), a runner step (#829), an acceptance pre-step (#849), a globalSetup (#821), a barrel forward (#848), an import with no twin (#848).

## .invariant

```
content ∈ repo(file) \ template(file)  ⟹  content ∈ fix(file)  ∨  fix(file) = file ∧ check(file) names content
```

boundary cases:
- the template owns the whole file (EQUALS) → the repo's additions live in a seam file the practice never writes (`jest.integration.excludes.ts`, `jest.integration.prepare.repo.ts`) or a command it runs (`prepare:ci`, `test:acceptance:prepare`); the first upgrade onto a seam is the one exception, named in the tests-any readme
- content the fix cannot read (a non-literal globalSetup) → treated as the repo's own: the file is left as found
- a move (domain-dir barrel) → each forward lands in the target barrel, merged, never replaced
- a rename onto another package (simple-type-guards → type-fns) → only symbols with a twin move; a file with any untwinned symbol is left as found

## .why

a fix runs unattended across every consumer. a dropped line shows up as a red ci run, or a flake, in a repo whose author never edited the file, with no apply step that reported the drop.

## .enforcement, per route

| route | enforcement |
|---|---|
| a foreign globalSetup | the check refuses by name; the fix returns as found (`jest.integration.config.globalsetup.declapract.test.ts`) |
| a repo setup, exclude, runner step, acceptance pre-step | a seam the template runs and the practice never writes (`jest-integration-prepare-repo`, `jest-integration-excludes`, `testWorkflowGates`) |
| a barrel forward on a domain-dir move | the merge lands every forward, in either apply order (`directory-structure-src/.declapract.integration.test.ts` [case2]) |
| a simple-type-guards import with no twin | the fix returns as found (`simple-type-guards` tests; `TYPE_FNS_TWINS` parity) |

## .scope

- covers: the `fix` of every practice in this repo
- does NOT cover: a file the template owns that the repo never edited; the first upgrade onto a new seam, which the readme names
