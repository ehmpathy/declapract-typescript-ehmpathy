# F5 — the close-capable ghlitch floor lives in cicd-service

- fork: raise `rhachet-roles-ghlitch` in the `rhachet` practice (where it is declared today, `minVersion('0.3.0')`), or declare a higher floor in `cicd-service/best-practice/package.json` beside the step that needs it
- taken: cicd-service
  - the wish bounds the change to the cicd practice
  - only consumers with these workflows call `--close`; a rhachet-wide raise would push a ghlitch bump on repos with no tunnel
  - both files are `CONTAINS` / `minVersion` checks, so two floors on one dep agree: the higher one satisfies both, and neither fix lowers the other
- rework: clean — move one line between two package.json templates
- confidence: 85%; the overlap of two practices on one dep is legal under minVersion, but is a pattern a reviewer may prefer to keep in one home
- where: `src/practices/cicd-service/best-practice/package.json`
- verdict: —
