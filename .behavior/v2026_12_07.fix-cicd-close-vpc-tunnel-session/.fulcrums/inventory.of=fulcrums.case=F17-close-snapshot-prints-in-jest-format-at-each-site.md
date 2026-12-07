# F17 — the close snapshot prints in jest format, one entry per site

## .the fork

- (a) reshape the close snapshot for a reader: a custom serializer that drops jest escapes, and one entry for the three identical close steps
- (b) keep jest format and one entry per site, as the shipped text prints

## .taken

(b). the snapshot proves the shipped text. a custom serializer adds code that can drift from the text a maintainer reads in the workflow, and the escape is a jest artifact that the byte-equal apply check proves is not in the yaml. one entry per site shows one hunk per site on a gate edit, which confirms all three sites moved together.

## .rework

clean. a serializer is one added file, and a dedupe is one changed test.

## .confidence — 75%, why not higher

two lanes of the l3 level raised the escape and the repeat as blemishes in two rounds, and a reader may still prefer the plain text. the choice follows the claim the snapshot makes.

## .where

`src/practices/cicd-service/__snapshots__/vpcTunnelCloseGuard.declapract.integration.test.ts.snap`.

## .verdict

best-guessed.
