# F3 — a hermetic fake aws, not a live aws test

## .the fork

- **A, taken**: the real-child test runs a real process through the real `execFileSync`, with a fake `aws` on PATH that fails when the bar is in its env. the live proof is the post-release run on an ehmpath host (vision case 4 [t2])
- **B**: add a test that calls the live aws cli against a real sso profile and the real imds

## .taken, and why

- this repo's ci has no aws cli, no sso session, and no imds; B fails on every run or skips, and a skip is forbidden
- the defect needs a host whose `credential_source` is `Ec2InstanceMetadata`; only an ehmpath host has it, and the wish names that run as the final proof

## .rework

clean. a live test is an added file; A stays as the hermetic complement.

## .confidence — 80%, why not higher

two peer lanes read the rule as a demand for a live call. the wisher may want a live test gated to ehmpath hosts.

## .where

`src/practices/tests-node/useKeyrack-export-child-env.declapract.integration.test.ts`

## .verdict

open.
