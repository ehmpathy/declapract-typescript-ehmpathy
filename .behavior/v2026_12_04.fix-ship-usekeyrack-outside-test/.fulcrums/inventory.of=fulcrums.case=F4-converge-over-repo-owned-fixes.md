# F4 · a hand copy converges even where it has a repo-owned fix

- fork: converge every hand copy onto the practice copy · converge only copies with no fix the practice lacks · flag, never fix
- taken: converge every hand copy
  - the wish asks that no second copy be left
  - a copy with a fix the practice lacks is the drift itself; the cure is that fix upstream, once
- rework: dirty — once adopters converge, a reversal re-forks each of them
- confidence 70%:
  - svc-protools' `src/infra/useKeyrack.ts` sets the ec2 metadata bar after the cred export; the practice copy sets it before (#941, #779, #753 open)
  - a converge regresses that repo until #941 lands — the #954 class
  - the repo's own `src/infra/useKeyrack.test.ts` repoints with the import and goes red, so the regression is loud, not silent
- a content gate on the delete alone would leave a file of another purpose in place while its importers are repointed at the practice copy; the importer repoint reads a path, never the target's contents, so the two halves move together by path
- where: the hand-copy bad-practice
