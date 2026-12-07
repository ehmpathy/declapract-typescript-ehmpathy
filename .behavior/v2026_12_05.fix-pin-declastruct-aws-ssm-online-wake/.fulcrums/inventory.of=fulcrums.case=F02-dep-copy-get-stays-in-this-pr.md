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

## what the commander rules

- keep A: no action
- choose B: ask the driver to split; the pin pr becomes one line

## the round i003 nitpicks of the two enroll lanes

fixed in this pr: the root path reads `.`; error paths assert an empty stdout; the stale vision lines carry the published-version text; the git root lookup and the `mapfile` call follow the paved forms.

left for the skill's own follow-up, since each is polish on a skill that may move to its own pr (see the fork above): one shared `require_value` across the six skills; a rename of the case11 `asMasked`; a `runDepCopyGet` test helper; the `--help` range by marker rather than line 3; snaps of the t1 and t5 stderr banners; the `(node exit 1)` text in the t4 snapshot.

## also deferred here

- a pin test for the cicd-service floor (below floor, at floor, linked): the wish bounds the diff; the floor check is declapract's own, covered by its suite
- a practice-level note for the two ssm grants: the grants belong to the declastruct-aws readme `## iam`, which the new error points to; an adopter-side note needs the commander's call on where it lives
