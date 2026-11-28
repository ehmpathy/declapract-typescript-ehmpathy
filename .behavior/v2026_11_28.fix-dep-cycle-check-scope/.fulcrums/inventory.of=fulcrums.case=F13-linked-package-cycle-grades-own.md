# F13 — a cycle in a package linked from outside the repo grades as own and fails the gate

## .the fork
dpdm resolves a `link:../peer` or `file:../peer` dep to its realpath, `../peer/src/…`, outside `node_modules/`. the grader places a cycle by path alone.
- (a) grade it own: exit 2, and the loop line names the linked package as the place to cure
- (b) grade it as a dep: pass, listed, since the loop lives in another repo
- (c) a third kind, `linked`: shown in its own section, not graded

## .taken
(a). the repo chose to link that source, and no published release stands between them: the next publish of either side ships the loop. a crew that links a peer can cure it there, or unlink. the error says so per loop:

```
loop: ../peer-pkg/src/a.ts → ../peer-pkg/src/b.ts → ../peer-pkg/src/a.ts · in a package linked from outside this repo; cure it there, or unlink it
```

## .rework
clean. (b) is one branch in `asModuleHome` (a `../` prefix reads as a dep home); (c) adds a section to the renderer. no caller depends on the current grade.

## .confidence
70%. ehmpathy crews link peer repos often in local work; a red gate there may read as friction rather than signal. cicd never sees a `link:../` dep, since the peer is absent there.

## .where
`lint/best-practice/.dpdm/grade.cycles.cjs` (`isLinkedFromOutside`, `asOwnCycleRefusal`) · grade.cycles.cjs case11 · catalog cells c28, c29 · peer review i006 r010 items 1, 3

## .verdict
open — for the director.
