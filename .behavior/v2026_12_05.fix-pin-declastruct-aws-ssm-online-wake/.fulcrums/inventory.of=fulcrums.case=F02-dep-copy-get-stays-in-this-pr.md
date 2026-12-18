# F02: the dep.copy.get skill stays in this pr, with the pin test and grant note as follow-ups

## the fork

the wish bounds the diff to the one minVersion line plus any fixture a snapshot of it needs. the commander asked for the ghlitch trace to be proven by a read, in the pr body. two readings:

- A: ship the read as a paved skill (`dep.copy.get`) with its acceptance case, so the next traveler repeats it with one call
- B: run the read once by hand, print it in the pr body, ship only the one-line pin; the skill goes to a follow-up pr

## taken

A. the read already exists as a skill; the tree is green (232 acceptance tests); a split pr is a clean rework: drop the skill, the `[case11]` block, its snapshots, and the boot entry.

## rework

clean. the skill has no caller outside its own test and the boot list.

## confidence

55%. the wish bound reads as B; the commander's "prove it by a read" reads as a one-time act. a reviewer raised the split twice.

## verdict

ruled B (split). `dep.copy.get` leaves this pr: the skill, the `[case11]` and `[case12]` blocks, their snapshots, and the boot entry are removed. the pin test and its snapshot stay. the skill rides its own tree, caught as the reseed dream `.dream/v2026_12_07.reseed.dep-copy-get-skill-in-its-own-tree.md`, owner this repo.

## the driver's read after round i004

two reviewers raised the split in three rounds, and both name the pin test as owed. the driver leans to B at 60/40 now (confidence in A fell to 40%). the split is a clean rework but a large hand edit (the `[case11]` block, 98 snapshot lines, the boot entry), and the driver has no paved restore. the recommendation to the commander: choose B, then the pin pr is one line, and the skill, its test, the git-root scene, and the pin test ride a second pr.

open items in the skill, all moot under B: the root of `--from` (take the git root with `-C` on the `--from` dir), the `exports`-hidden package.json case, a git scene and a `rev-parse` shim case, the `require_value` extraction, the `--help` marker range.

## polish on the skill, left with it (the i003 nitpicks of l1)

the `--help` extract as a named helper; the lookup dir as a named transformer (`asFromDir`); node-to-bash fields read by name rather than by line order; the case11 `asMasked` renamed. each is a clean edit in a skill that may leave this pr.

## the round i003 nitpicks of the two enroll lanes

fixed in this pr: the root path reads `.`; error paths assert an empty stdout; the stale vision lines carry the published-version text; the git root lookup and the `mapfile` call follow the paved forms.

left for the skill's own follow-up, since each is polish on a skill that may move to its own pr (see the fork above): one shared `require_value` across the six skills; a rename of the case11 `asMasked`; a `runDepCopyGet` test helper; the `--help` range by marker rather than line 3; snaps of the t1 and t5 stderr banners; the `(node exit 1)` text in the t4 snapshot.

## also deferred here

- a pin test for the cicd-service floor (below floor, at floor, linked): the wish bounds the diff; the floor check is declapract's own, covered by its suite
- a practice-level note for the two ssm grants: the grants belong to the declastruct-aws readme `## iam`, which the new error points to; an adopter-side note needs the commander's call on where it lives
