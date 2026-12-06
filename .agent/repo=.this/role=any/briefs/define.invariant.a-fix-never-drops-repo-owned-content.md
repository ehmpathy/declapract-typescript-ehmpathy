---
name: define.invariant.a-fix-never-drops-repo-owned-content
description: a practice fix that moves or renames the repo's own code never deletes code the repo wrote; where it cannot keep it, it leaves the file as found and the plan names it. a file the template owns is the template's, overwritten whole
type: invariant
---

# define.invariant.a-fix-never-drops-repo-owned-content

## .what

a practice `fix` that moves, renames, or repoints the repo's own code never deletes code the repo wrote. where it cannot carry that code across, it returns the file as found, so declapract plans it as a manual fix, and the check's message names what would be lost.

a file the template owns (a config, a workflow, a `test:*` command) is not repo-owned. the template wins, overwritten whole; no seam keeps a repo's edit to it (`rule.forbid.local-deviation-seams`).

## .kind

**nurture** — chosen after migrations that each deleted repo code in silence: a barrel forward lost on a domain-dir move (#848), an import with no twin lost on a package rename (#848).

## .invariant

```
file ∉ template-owned ∧ content ∈ repo(file)  ⟹  content ∈ fix(file)  ∨  fix(file) = file ∧ check(file) names content
file ∈ template-owned                          ⟹  fix(file) = template(file)
```

boundary cases:
- the template owns the whole file (EQUALS) → overwritten whole; a repo need it lacks is generalized into the template for every repo, or named an antipattern
- a move (domain-dir barrel) → each forward lands in the target barrel, merged, never replaced
- a rename onto another package (simple-type-guards → type-fns) → only symbols with a twin move; a file with any untwinned symbol is left as found

## .why

a migration fix runs unattended across every consumer, over code each consumer wrote. a dropped line shows up as a red ci run in a repo whose author never saw the apply drop it.

## .enforcement, per route

| route | enforcement |
|---|---|
| a barrel forward on a domain-dir move | the merge lands every forward, in either apply order (`directory-structure-src/.declapract.integration.test.ts` [case2]) |
| a simple-type-guards import with no twin | the fix returns as found (`simple-type-guards` tests; `TYPE_FNS_TWINS` parity) |

## .scope

- covers: the `fix` of every practice in this repo that moves, renames, or repoints repo-owned code
- does NOT cover: a file the template owns, whether or not the repo edited it
