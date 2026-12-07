# F05: the outside-root path of dep.copy.get has no fixture

## the fork

`asRepoRelative` prints a path that does not sit under the git root as it is (an absolute path). a reviewer asks for a case that runs in a git repo with a `--from` or a dep outside the root, snapped. two readings:

- A: build the case: a temp repo, plus a dep copy reachable from outside its root
- B: leave it: the pass-through is the documented default of "trimmed where they sit under the root", and any outside-root path is host-bound

## taken

B. node's module lookup walks parent dirs from the file's realpath; a dep outside the temp repo's root is reachable only through a path above the repo (a global pnpm directory), which is a host path no snapshot can keep stable. the in-repo cases prove the trim; the pass-through is one line.

## rework

clean. one more temp tree and one snapshot with a masked absolute path.

## confidence

65%. the residual doubt is a reviewer who wants every line of the helper under a test.

## verdict

closed, option A. two reviewers showed that the realpath walk makes the case hermetic: a symlink inside the temp repo that points at a second temp tree. built as `[case12][t2]` of `src/repoSkills.declapract.acceptance.test.ts`, with stdout and stderr snapped and the second tree masked `<ext>`. the driver's first take was wrong.
