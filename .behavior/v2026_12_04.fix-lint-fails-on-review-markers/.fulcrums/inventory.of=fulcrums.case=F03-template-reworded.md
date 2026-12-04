# F03 — the shipped `resources.parameters.ts` comment drops the marker word

## .the fork
- a: reword the jsdoc `.note = @declapract:review — …` in the persist-with-rds template
- b: leave it; adopters clear it by hand

## .taken
a. it is a best-practice template, applied whole (EQUALS) into every persist-with-rds adopter. with the new gate, every such adopter goes red on a marker that each re-apply restores. no human can ever clear it. a reword keeps the note and drops only the marker word.

## .rework
clean: one comment line in one template.

## .confidence — 95%

## .where
`src/practices/persist-with-rds/best-practice/provision/aws/resources.parameters.ts:45`

## .verdict
awaited — commander review.
