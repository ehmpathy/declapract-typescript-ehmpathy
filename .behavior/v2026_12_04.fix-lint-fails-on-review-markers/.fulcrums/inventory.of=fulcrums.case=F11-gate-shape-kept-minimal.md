# F11 — the gate's shape stays minimal

## .the fork

five small shape proposals from the l3 reviews, each weighed against "change no more than the gate needs":

| proposal | taken | why |
|---|---|---|
| ship the exit classifier as its own executable file | keep it inline in `package.json` | one gate, one caller; a new emitted file costs every adopter; the snapshot and case1 pin the text |
| lift the test's fixture operations to `src/.test/` | keep at the leaf | one consumer → its leaf (`rule.require.most-common-denominator`) |
| rename `practiceTemplateIssueRefs` | keep the name | its one reason, "what an emitted template must not carry", is unchanged; the describe names all three |
| add a right boundary to `@declapract[:]review` | none | a word that starts as the marker is a stamp variant a human must see |
| add a `safe.directory` exit-128 case | none | same branch case5 pins; a foreign-owned fixture needs root |
| list `test:lint:practs` in `package-json-order` | leave unlisted | `test:lint:cycles` is unlisted too; the sorter keeps unlisted keys in place, and another practice's snapshots would churn |
| run the gate at apply time, in the upgrade skill | none | the wish puts the gate in `test:lint`; a run at apply is a separate feature of another skill |

## .rework

clean: each is a local edit with no caller hardened against it.

## .confidence

85%. each is a taste call; none changes what the gate reports.

## .where

`src/practices/lint/best-practice/package.json`, `src/practices/lint/lint-practs-command.declapract.integration.test.ts`, `src/practiceTemplateIssueRefs.declapract.integration.test.ts`.

## .verdict

best-guessed; awaits review.
