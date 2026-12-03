# inventory of fulcrums

| case | title | rework | status | confidence |
|---|---|---|---|---|
| [F1](./inventory.of=fulcrums.case=F1-raw-minversion-cure-lives-in-declapract.md) | #816: the raw `@declapract{…}` cure lives in declapract's CONTAINS fix, reseeded there | clean | ruled: lean stands | 80% |
| [F2](./inventory.of=fulcrums.case=F2-timestamps-keeps-grep-binary-skip.md) | #819: secrets scans binary blobs with `-a`; timestamps keeps `-I` this release | clean | open | 75% |
| [F3](./inventory.of=fulcrums.case=F3-web-app-use-case-waits.md) | #848 items 6, 9: a web-app use case and a base hoist are a new surface; they wait | clean | open | 85% |
| [F4](./inventory.of=fulcrums.case=F4-npm-pin-stays-at-major.md) | #834: publish keeps `npm@11` from #528; a clamp refuses `npm@latest` | clean | open | 85% |
| [F5](./inventory.of=fulcrums.case=F5-public-package-reads-visibility.md) | #814 #817: `private: true` only for a service with no public sign; every other repo flagged for the owner, never an inferred `false` | clean | ruled: lean stands; amended 2026-12-03 per fail-open-publicity, director read owed | 80% |
| [F7](./inventory.of=fulcrums.case=F7-test-job-cap-lands-after-a-shard.md) | #831: the 7-min cap lands as asked; an adopter shard at 6m36s is named with its one-number cure | clean | ruled: lean stands; cure noted in the pr body | 60% |
| [F8](./inventory.of=fulcrums.case=F8-timestamp-refusal-stays-on-one-stream.md) | #836: the refusal goes to stderr once; git sends hook stdout to stderr | clean | ruled: lean stands | 85% |
| [F9](./inventory.of=fulcrums.case=F9-855-lands-in-this-pr-via-the-tree-commit.md) | #855: the unread-keys tree's fix commit is picked into this pr, credited, per the director's ask | clean | open | 75% |
| [F10](./inventory.of=fulcrums.case=F10-replan-subset-keys-on-resource.md) | #842: the replan subset check keys on class + slug + action; a half-made gate create still converges as an update | clean | open | 85% |
| [F11](./inventory.of=fulcrums.case=F11-855-ships-in-a-pr-that-supersedes-903.md) | #855: the paved cutover cuts a new branch, so the fix ships in a pr that supersedes #903, not in #903 | clean | ruled: keep #904, close #903 | 70% |
| [F12](./inventory.of=fulcrums.case=F12-usekeyrack-template-split-is-its-own-change.md) | #855: the useKeyrack template keeps one file; a split into one module per procedure ships as its own change | clean | open | 75% |
| [F13](./inventory.of=fulcrums.case=F13-own-key-gate-reads-the-manifest-until-rhachet-gates-it.md) | #855: the template reads the repo's own keyrack manifest until rhachet sources strict over own keys; the cure is reseeded there | clean | open | 80% |
| [F14](./inventory.of=fulcrums.case=F14-globalsetup-cure-is-a-prepare-repo-seam.md) | #821: a foreign `globalSetup` moves into a `jest.integration.prepare.repo.ts` seam the prepare runs and no upgrade writes | clean | open | 75% |
| [F15](./inventory.of=fulcrums.case=F15-addition-guard-covers-the-integration-config-first.md) | #821 #829 #849: the integration config refuses every repo addition it reads this release; the other rewritten templates follow as one followup, each with its seam shipped | clean | open | 70% |
| [F16](./inventory.of=fulcrums.case=F16-seam-loaders-stay-in-each-template-under-a-parity-clamp.md) | the excludes and repo-prepare loaders stay copied in each template, clamped equal from `src/practices/`; a shared seams leaf ships as its own change | clean | open | 75% |
| [F17](./inventory.of=fulcrums.case=F17-deprecated-dir-move-table-unifies-as-its-own-change.md) | the old-dir move rules stay in their four readers this release; one `DEPRECATED_DIR_MOVES` table ships as its own change | clean | open | 80% |
| [F18](./inventory.of=fulcrums.case=F18-src-alias-and-oldest-dir-fixers-move-to-the-ast-reader-as-their-own-change.md) | old-import-paths moves whole onto the AST reader this round; the src-alias and oldest-dir fixers follow as their own change | clean | open | 75% |
| [F19](./inventory.of=fulcrums.case=F19-importers-of-a-refused-twin-move-wait-on-the-shared-move-reader.md) | importers of a refused twin move break loud until the pair is merged; the shared move reader that defers them ships with the F17 table | clean | open | 70% |
| [F6](./inventory.of=fulcrums.case=F6-additions-get-named-seams.md) | #821 #829 #849: each repo-local addition gets a seam the practice names; `globalSetup` refuses instead | clean | open | 80% |
