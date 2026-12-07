# F5 — practices that import sdk-environment get its floor from their use case

## .the fork

- the `enroll-impl-arch-defects` lane (its third item): templates in `persist-with-rds`
  (`resources.parameters.ts`, `connection.config.js`) and `node-service`
  (`sdkAwsLambdaAskAncient.ts`) import `sdk-environment`, yet neither practice's `package.json`
  declares it. a consumer that skips both `environments` and `logs` would get no floor
- options: (a) add the `0.1.7` floor to `persist-with-rds` and `node-service` too · (b) leave the
  floor with its two declarers, since no use case can reach the gap

## .taken, why

- (b). the gap the reviewer names is unreachable, on the record:
  - `src/useCases.yml`: `node-service` appears only in `lambda-service`, which lists `environments`
    and `logs`. `persist-with-rds` appears only in `lambda-service-with-rds`, which extends
    `lambda-service` directly. so every use case that ships either importer also ships both declarers
  - a repo-wide clamp enforces this for every use case and every import:
    `src/practiceTemplateImportsDeclared.declapract.integration.test.ts` asserts each bare package
    a best-practice `.ts` or `.js` template imports (`import … from` or `require(…)`) is declared
    by some practice in the same use case. the `.js` and `require` reach covers
    `persist-with-rds/…/connection.config.js`, the one importer that calls `getEnvironment`
- the same is true for a bin call: `serverless` runs `sdk-environment get commit` bare in three
  package scripts, with no floor of its own. `serverless` ships only in `lambda-service`, beside
  both declarers, and `src/packageCommandsCallDeclaredBins.declapract.integration.test.ts` [case4]
  enforces it: each bin a command calls bare must have its package declared by a practice present
  in every usecase with the caller (a global cli like `eas` is on record instead)
- both clamps bite on this gap: with the `sdk-environment` key hidden in both declarer templates,
  [case4] reddens on the three `serverless` scripts, and the import clamp on every importer,
  `connection.config.js` among them. restored → green
- (a) would add two more sites that must move on every future bump — the very drift F4's dream
  guards against. one declarer per concern, with the clamp that proves reach, is the smaller surface
- the wish's done-means and its "and any other" read on practices that **declare** sdk-environment;
  none else does. its outcome line says every practice that **names** sdk-environment pins `0.1.7`:
  read as an adopter outcome, every namer's adopter gets the floor, since each namer is proven to sit
  beside a declarer in every usecase; read as a template outcome, it is option (a), the rework below

## .rework

- clean: two one-line floors in two `package.json` templates, if the council prefers them

## .confidence: 92%, why not higher

- a future use case could pair `persist-with-rds` with no `environments`. the extant clamp would
  then go red, so the gap cannot ship silent, but the call rests on that clamp

## .where

- `.reviews/peer/5.1.execution.from_vision._.review.i003.*.r011._.given.by_peer.enroll-impl-arch-defects.md`, its third item
- `.reviews/peer/5.1.execution.from_vision._.review.i005.*.r011._.given.by_peer.enroll-impl-arch-defects.md`,
  its first three items: the two clamp blind spots this entry now names as closed, and the call to
  declare the floor in each user practice instead

## .verdict

- awaits council
