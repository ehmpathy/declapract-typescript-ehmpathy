# a001 — declapract applies one practice's files in any order, one fix at a time

## .statement

within one apply, declapract runs each matched file's fix to completion before the next, and
promises no order across files. each fix reads the disk as the prior fixes left it.

## .who rests on it

`directory-structure-src/bad-practices/domain-dir`: the outer `domain/index.ts` barrel and the inner
`domain/objects/index.ts` barrel move onto one path. each fix reads from the disk which side of the
move the other is on (`getOneOuterBarrelBesideInner`, `getAllForwardsLanded`), so the merge is
correct whichever runs first.

## .evidence

- declapract sorts one apply deepest path first (cross-path-sort deepFirst), so a full apply runs
  the inner barrel before the outer one
- a file-scoped apply runs one file per call, in the caller's order
- `directory-structure-src/.declapract.integration.test.ts`: `[case2]` proves one full apply, inner
  first, and outer first; `[case3]` proves three barrels, one nested, in one full apply

## .strength

strong: the fix reads the disk, never an order. a break means two fixes run at once over one path.

## .blast radius

two fixes run at once: both read the inner barrel unmoved, and the second write drops the forwards
the first carried. the repo's domain exports vanish from its barrel, and its build breaks loud on the
first import of one.

## .required response on a break

surfaced: the build fails at the first import of a lost export, and the plan after the apply still
flags `domain-dir`. no silent loss reaches a release.

## .review by

2027-06-01, or on a declapract major bump.
