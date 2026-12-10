# F1 — order only, not a child-env strip

## .the fork

- **A, taken**: move `AWS_EC2_METADATA_DISABLED=true` after the export. the export inherits the env
  as it stands
- **B**: also have `exportAwsCredentialsFromSsoProfile` pass the child an env with the bar removed,
  so a bar that the parent env already set (inventory c08) cannot reach the export either

## .taken, and why

- A is what the wish and #916 name, and what svc-proknow proved on a real ehmpath host
- B widens the export's contract: it then needs `env` as an input, and it overrides a bar a human
  may have set on purpose
- no read shows a parent-set bar on any ehmpath host today. B guards a case not yet seen

## .rework

clean. B adds one `env` option to the `exec` call and a test case; no caller changes.

## .confidence — 85%, why not higher

a stray `AWS_EC2_METADATA_DISABLED=true` in a shell rc would reproduce the defect exactly, and its
error reads as a stale login, which misleads. if the wisher wants that case closed, B is the fix.

## .where

`src/practices/tests-node/best-practice/src/infra/useKeyrack.prep.ts` — `exportAwsCredentialsFromSsoProfile`

## .flipped at execution — B taken

the first execution round took A. five peer lanes then pushed on B, across two levels: one level-1
blocker, three level-1 nitpicks, and a level-3 structural report. their read, which i now take:

- B is safe for the export alone. a bar the child sees can only break an imds profile's export; a
  no-imds source never reads it. so a strip from that one child call overrides no bar a human
  could want there. my A-side worry, that B overrides a deliberate bar, applies to the suite's sdk
  callers, which B does not touch
- B makes [i2] structural. the export child gets its own env, so the line order of `useKeyrack` no
  longer decides whether the export meets a bar. the order stays, as depth, and F2 is unchanged
- the c08 cell closes: a parent-set bar no longer misnames the fix as a stale login
- B is the clean rework this entry named: one `env` option on the `exec` call, plus a clamp

built: `asEnvWithoutEc2MetadataBar`, an `env` option on `exportAwsCredentialsFromSsoProfile`'s `exec`
call, and the leaf clamp `exportAwsCredentialsFromSsoProfile [case6]`. i proved the clamp bites: with
the strip removed, 1 test fails; restored, 596 pass.

confidence 75%, since the wisher approved the vision with A. a reversal is clean: drop the strip and
the clamp. this flips a call the vision recorded, so the pr body's pushback footnote names it.

## .verdict

flipped to B at execution; open for the wisher to confirm.
