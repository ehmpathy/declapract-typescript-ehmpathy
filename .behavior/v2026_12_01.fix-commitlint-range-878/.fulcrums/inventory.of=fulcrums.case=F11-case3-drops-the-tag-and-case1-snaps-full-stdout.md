# F11 — [case3] drops the tag setup, and [case1] [t1.1] snaps full stdout

- **fork:** two edits the l3 test-intent reviewer asked to revert
  - (a) [case3] [t3] no longer lays out a tagged release HEAD: the range ignores tags, so the tag setup left with the last-tag range
    - (a1) keep it gone
    - (a2) restore `tagHead: true`
  - (b) [case1] [t1.1] snaps the full stdout with each wall of `x` read as its width, where it snapped only the verdict lines
    - (b1) keep the full-stdout form
    - (b2) revert to verdict lines
- **taken:** (a1) and (b1)
- **why:**
  - (a1) the tag is not part of the new range, so a tagged HEAD adds no input to it; the scenario the old [t3] guarded (a release commit on top of the squash) is kept by [t3] and by [t7] (the #860 shape). a tag in the history would test that git tags exist, not that the range is right
  - (b1) an l1 reviewer (`ergo-snapshot-visual-blemishes`) raised the verdict-only shape as a blocker, since the same commitlint contract was snapped in two shapes; the full-stdout form is a superset, so no assertion got weaker, and the input echo is now visible
- **rework:** clean for both. (a2) is one `git tag` line in the scene builder; (b2) is a helper and one snapshot
- **confidence 70%, why not higher:** two reviewers gave opposite advice on (b), and the tag in (a) is cheap to keep
- **where:** `src/practices/conventional-commits/commitlint-squash-body.declapract.integration.test.ts`
- **verdict:** open
