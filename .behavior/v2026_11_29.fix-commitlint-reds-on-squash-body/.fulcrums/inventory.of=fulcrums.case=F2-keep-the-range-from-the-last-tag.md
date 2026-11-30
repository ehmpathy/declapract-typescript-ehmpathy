# F2 — keep the lint range from the last tag

- fork
  - A: keep `--from $LAST_TAG`; cure the red in the config (F1)
  - B: lint only the branch's own commits (`--from $(git merge-base origin/main HEAD)`), so a commit already on main never reds a later pr
- taken: A
  - #860 is `release/v0.51.2`, one commit atop main; B would cure it, but it would lint only the release commit
  - on main and on a release, B lints naught, so the commits about to ship go unlinted
  - B is a contract change to `test:commits` for every consumer; A changes no consumer
- rework: clean — one package.json command line in the template and the root, plus a test of the range
- confidence: 80% — B ends the whole class "a commit on main reds every pr", not only the footer case; a reviewer may weigh that above release coverage
- where: `1.vision.yield.md` `.open questions & assumptions`
- verdict: —
