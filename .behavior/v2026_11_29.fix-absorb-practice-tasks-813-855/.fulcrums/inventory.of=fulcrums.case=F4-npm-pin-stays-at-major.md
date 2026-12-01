# F4 — #834: publish keeps `npm@11`; a clamp refuses `npm@latest`

## .the fork
- pin the exact oidc floor, `npm@$MIN_VERSION` (11.5.1), as the issue asks
- keep `npm@11` from #528, which sdk-environment lacked only because it had not upgraded

## .taken
keep `npm@11`, and add the clamp the issue asks: a check that refuses `npm@latest` in any workflow template. an npm minor has not raised the node floor within a major; an exact pin would freeze every repo on 11.5.1's bugs.

## .rework
clean: one string.

## .confidence
85%.

## .where
`src/practices/cicd-package/best-practice/.github/workflows/.publish-npm.yml:56`.

## .verdict
open.
