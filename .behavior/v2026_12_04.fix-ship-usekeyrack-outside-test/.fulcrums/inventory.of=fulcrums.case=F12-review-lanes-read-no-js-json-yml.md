# F12 · the execution review lanes read no `.js`, `.json`, or `.yml`, so two blockers name files the lane never saw

- fork, raised by the behavior-intent-coverage lane on execution: its blocker.1 says the connection config wire and the `tsconfig.build.json` exclude are absent; its blocker.2 says the demo repos lack `declapract.use.yml`
  - option a: edit `5.1.execution.from_vision.guard` so the lanes read `**/*.{ts,js,json,yml,sh,md,snap}` — needs `rhx route.mutate grant allow`, a human lever this route does not have
  - option b: dispute both blockers with the current files quoted, and leave the guard edit to a human
- taken: b
  - every lane's header reads `paths: **/*.{ts,sh,md,snap}`, `join: intersect`; `connection.config.js`, `tsconfig.build.json`, and each `declapract.use.yml` fall outside it
  - `git status --short` shows ` M …/provision/schema/connection.config.js` and ` M …/typescript-node/best-practice/tsconfig.build.json`; `rhx globsafe --hidden` shows a `declapract.use.yml` in all five demo repos; the clamp that reads them runs green (32 passed)
  - the grant is the human's to give; the refutation is complete without it
- rework: clean — one glob in one guard, once a human grants the edit
- confidence 92%: the files are in the diff and the clamp runs; only the lane's view is narrow
- where: `.behavior/v2026_12_04.fix-ship-usekeyrack-outside-test/5.1.execution.from_vision.guard` (each `--paths-with`)
- verdict: _awaits the commander's pr review_
