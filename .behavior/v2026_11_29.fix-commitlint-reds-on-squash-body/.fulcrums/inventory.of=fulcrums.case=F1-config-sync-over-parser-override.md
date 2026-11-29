# F1 — cure by config sync, not a parser override

- fork
  - A: sync root `commitlint.config.js` to the template (footer warn 140), clamp the drift
  - B: also ship a `parserPreset` that nulls `issuePrefixes`, so a `#NNN` never opens a footer
- taken: A
  - the template already passes the squash body; only the root drifted
  - B changes reference parse for every consumer to fix a red that no consumer has
- rework: clean — B is an additive config key in one template file, with the same test
- confidence: 85% — B is a truer parse; a reviewer may prefer it
- where: `1.vision.yield.md` `.open questions & assumptions`
- verdict: —
