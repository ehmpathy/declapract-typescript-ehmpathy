# F15 — a refusal another tool owns keeps that tool's shape

## .the fork
two refusals an adopter can meet are not rendered by the grader:
- the `.dpdmrc.yaml` check's `ConstraintError`: declapract prints it in helpful-errors' shape, a long header, then the metadata as json, the fix in its `hint` key
- dpdm's own crash (c12, e.g. `Error: No entry files were matched.`): dpdm prints it, and the command stops before the grader runs

the choices:
- (a) leave each in its owner's shape; the vision already says c12 shows dpdm's own error
- (b) wrap each: catch dpdm's failure in the command and reprint it as a `💥 MalfunctionError` with a `fix:` line; reshape the check's error so its fix sits in the message, not the `hint`

## .taken
(a). the `.dpdmrc.yaml` refusal renders like every other declapract check in this repo, which all put the fix in `hint`; a bespoke shape for one check would split that. dpdm's error is the diagnosis, and a wrapper in a one-line shell command would trade dpdm's exact text for a paraphrase, plus a second exit code path in the command.

## .rework
clean. (b) is a message rewrite in `.dpdmrc.yaml.declapract.ts` and a `|| { …; exit 1; }` arm in the `test:lint:cycles` command, then a resnap of `.dpdmrc.yaml` case3, `lint-cycles-command`, and `pg-pool-patch` [t3].

## .confidence
75%. a reviewer weights "every refusal names its fix" over "each tool keeps its shape"; both are defensible.

## .where
`lint/best-practice/.dpdmrc.yaml.declapract.ts` · `lint/best-practice/package.json` `test:lint:cycles` · cell c12 · peer review 5.3 i002 r11 nitpick.9

## .verdict
open — for the director.
