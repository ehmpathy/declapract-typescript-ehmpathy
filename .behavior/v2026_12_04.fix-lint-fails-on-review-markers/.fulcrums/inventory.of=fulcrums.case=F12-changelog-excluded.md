# F12 — the gate skips a root `CHANGELOG.md`, and the stderr names reword as the misfire close

## .the fork

- no exclude at all, as F06 set for route archives
- one exclude, `':(exclude,glob)**/CHANGELOG.md'`, for the file a release tool writes from commit subjects, at the root or in a nested package

and, for the stderr's misfire clause:

- "remove a misfire with its why in the pr body" (the cure's text)
- "reword a line that only quotes the word"

## .taken

exclude `CHANGELOG.md`, and say "reword". F06's ground is that a misfire costs a driver one reword; a changelog line breaks that ground, since a release tool regenerates it from a commit subject like `fix(lint): clear … markers`, so no human can reword it and the gate would stay red forever. no stamper writes there, so the exclude opens no path for a real marker. the old clause named a pr-body step that no tool reads, so it pointed to an escape that does not exist; the reword close is the one that turns the gate green, and case5b proves red, then green by reword.

route archives keep F06: their prose is human-written and rewordable.

## .rework

clean: drop the pathspec, or restore the clause, then resnap.

## .confidence

85%. lower because a repo may keep its changelog under another name; that case is a reword the adopter cannot make, and would owe a second pathspec. case5c proves both the root and a nested `packages/app/CHANGELOG.md`.

## .where

`src/practices/lint/best-practice/package.json`, `test:lint:practs`; case5b and case5c.

## .verdict

split by the commander on pr #952 (seed S01). the `CHANGELOG.md` exclude stands. the reword clause is overruled: the stderr now says why a marker fails ci (each is an open ask an upgrade left, and it would ship unanswered) and recommends no reword.
