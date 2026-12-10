# F4 — test polish follows the extant file's style, and the approved vision stays unedited

## .the fork

- **A, taken**: keep the new cases in the style the extant `useKeyrack.prep.ts.declapract.test.ts` uses (setup in `when` for the `useKeyrack` describe, several asserts in one `then`, a `describe` fed by injected boundaries), keep the integration file's facet name, and record vision drift as amendments in the 5.1 yield
- **B**: restyle the new cases against the nitpicks: split each `then`, move setup into `given`, rename the file, snapshot every env, add an end-to-end `useKeyrack` case, edit the approved vision

## .taken, and why

- each point is graded a nitpick, no shipped harm, and the reviewers say so (the lane that raised the `then` bundle calls it "a low-priority consistency cleanup")
- B restyles a file whose other cases the same nitpicks would flag; a half-restyle breaks consistency inside the file
- the vision is approved; the amendments sit in `5.1.execution.from_vision.yield.md` and the catalog, so the vision is not edited

## .rework

clean. each point is an isolated edit and can land in a followup.

## .confidence — 78%, why not higher

the count of nitpicks is high, and the wisher may prefer the restyle in this change.

## .where

`src/practices/tests-node/best-practice/src/infra/useKeyrack.prep.ts.declapract.test.ts`, `src/practices/tests-node/useKeyrack-export-child-env.declapract.integration.test.ts`

## .verdict

open.
