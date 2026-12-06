# F14 — the gate's suite stays a `.integration.test.ts`, with no `.acceptance.test.ts` beside it

## .the fork

- file the gate's tests as `.acceptance.test.ts`, since the gate is a cli contract a ci caller reads
- keep them as `.integration.test.ts`, the grain of the peer `lint-cycles-command` suite

## .taken

keep integration. in this repo `.acceptance.test.ts` means a blackbox run of the built `declapract` cli against a built `dist/`, and four such files exist. the gate is no `declapract` command: it is a shell command text this repo ships into an adopter's `package.json`. its suite runs that text through real `sh`, real `git`, and real `npm` in real temp repos, which is blackbox in effect, and it snaps every output variant. the peer `lint-cycles-command.declapract.integration.test.ts` covers the same shape of contract at the same grain.

the adopter-path journey an acceptance suite would cover is run by `rhx declapract.walk`, and its five gate steps are pasted in `review/self/for.5.3.verification._.has-critical-paths-frictionless.md`.

## .rework

clean: a rename of one test file, with its snapshot file, and no code change.

## .confidence

80%. two lanes raised it as a nitpick, and both said the peer convention may make it deliberate. a strict read of the grain table wants an acceptance file for a cli contract.

## .where

`src/practices/lint/lint-practs-command.declapract.integration.test.ts`.

## .verdict

best-guessed; awaits review.
