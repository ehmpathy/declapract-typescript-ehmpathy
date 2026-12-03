# F22 — the aws credential export's real-cli proof is the extant `catch-cause-narrowed` suite

## .the fork
the 5.3 mech-external-contracts review (blocker 1): `exportAwsCredentialsFromSsoProfile` shells out to `aws configure export-credentials`, and every test this pr touched stubs the `exec` boundary.
- (a) add a second real-cli suite beside the unit stubs
- (b) cite the real-cli suite that already exists, unchanged by this pr

## .taken
(b). `src/practices/tests-node/catch-cause-narrowed.declapract.integration.test.ts`, `describe('exportAwsCredentialsFromSsoProfile against the real aws cli (#784 #806)')`, on main (last touched by #827), spawns the real `aws` under a scratch `HOME` with no host creds:
- [case1] an sso profile with no cached login → a `ConstraintError` that names `aws sso login --profile surf-sso`, its cause the real cli's own `Command failed: aws configure export-credentials …`
- [case2] a profile the real cli reads offline → the real env-format block parsed into `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`
that is the floor the rule asks for (a real failure) and the success shape too. this pr changes neither the export nor its exec call; the review's diff scope did not reach the extant suite, so it read the stubs alone. a second suite would duplicate the first.

## .rework
clean: a second suite can be added with no change to the export.

## .confidence
90%: the suite runs in every integration run (1882 passed at 5.3), with `aws` on the ci runner

## .where
`src/practices/tests-node/catch-cause-narrowed.declapract.integration.test.ts:139`; `src/practices/tests-node/best-practice/src/.test/useKeyrack.ts:63`

## .verdict
open
