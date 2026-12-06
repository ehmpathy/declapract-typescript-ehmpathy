# F12 — the useKeyrack template split is its own change

## .the fork
#855 adds two exports to the shipped template `tests-node/best-practice/src/.test/useKeyrack.ts`: `getAllOwnKeyrackManifestPaths` and `getAllKeyrackKeyNamesForEnv`, so each is clamped alone. the scopeleaks review asks that each move to its own module.
- (a) split now: one template file per procedure, in this pr
- (b) keep the one template file; the split ships as its own change

## .taken
(b). a template file is a contract with every consumer:
- each new `src/.test/*.ts` template is a file every consumer's `declapract apply` writes, and an EQUALS check every consumer's plan reads
- the file already exported six procedures before this pr (`useKeyrack`, `isAwsAuthDeclared`, `getOneKeyrackEnvForAcceptance`, the aws sso trio); a split of two leaves the shape half-done, a split of eight is a new surface beyond #855
- the #855 fix is the outcome owed downstream (svc-app-usage-events 3.1); a surface change rides behind it

## .rework
dirty if done later only in the sense that consumers then pick up new files; it is clean for this pr: naught here depends on the one-file shape. caught as a dream: `dreams/v2026_12_03.followup.usekeyrack-template-split.md`

## .confidence
75%: the rule is plain, and a reviewer may weigh the half-step as worse than none

## .where
`src/practices/tests-node/best-practice/src/.test/useKeyrack.ts`

## .verdict
open
