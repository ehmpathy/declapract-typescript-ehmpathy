# F9 — #855 lands in this pr, via the unread-keys tree's own commit

## .the fork
the wish leaves a task owned by a live tree open, with the tree as its reason, and the vision triaged #855 that way. the director then asked for "the pr for #855 and the rest of the absorb set", one pr, open and green, so svc-app-usage-events can pass its stone 3.1 once it releases.

- (a) take #855 here: pick the tree's fix commit `4f5f25a fix(tests-node): test suites demand only the keys the repo declares` (plus `6ed06db` and `489e3a0` if the fix leans on them) onto this branch, credit the tree, and mark #855 fixed here
- (b) leave #855 to its tree: the tree's route reached 5.3 verification and its branch is pushed, but it has no pr and sits 7 behind main; it would ship as its own pr

## .taken, why
(a). the director's later ask outranks the wish's earlier rule, and names #855 first. the fix already exists and passed its own route, so a pick costs a rebase, not a rewrite. one pr also means one release for svc-app-usage-events to wait on.

## .rework
clean: revert the picked commits here and restore #855's triage entry to "left open, owned by the tree"; the tree's branch is untouched.

## .confidence
75%. low because the ask may mean "a pr that fixes #855, alongside the absorb pr" (b), and because the tree's clone may still open its own pr on the same commit, which would then merge as a no-op or conflict.

## .where
this branch's history; `1.vision.yield.md` triage entry for #855; the pr body.

## .verdict
open — a best-guess, reported to the director with the pr link.
