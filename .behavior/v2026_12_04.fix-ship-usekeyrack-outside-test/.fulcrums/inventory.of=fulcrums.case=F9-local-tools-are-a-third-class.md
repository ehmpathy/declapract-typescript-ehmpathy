# F9 · a local-only util that tests, provision, and commands share is a third class, beside prod and test assets

- fork, raised by the repo-rules peer lane on execution: `rule.forbid.test-assets-in-src` names `best-practice/src/utils/useKeyrack.ts` as a mis-file and sends a test asset to `src/.test/assets/`
  - option a: ship at `src/.test/assets/useKeyrack.ts`, as the rule's example says
  - option b: ship at `src/utils/useKeyrack.ts` (F1), and amend the rule to name the class it lacks
- taken: b
  - the rule's own test asks one question — who imports this, the artifact or the test harness? after this fix the answer is neither: the jest prepares (harness), the connection config and the operator commands (local tools a human runs), never the deployed artifact
  - option a breaks the rule's own third enforcement line: `src/contract/commands/*.ts` is a non-dot `src/**` path, and it would import a test asset. so the rule, read literally, forbids both homes; it has no slot for this file
  - the wish names "outside `.test/`" as the outcome, and the director approved `src/utils/` (F1) at the vision gate
  - the rule's harms each have an enforcement here: "ships in the artifact" — the `tsconfig.build.json` exclude (F8); "reads as prod code" — the template's `.note` says it is local-only; "a prod path can import it" — the dream that lints `src/contract/api/`
- rework: clean — the rule amend is one section in one brief; the location is F1's, already approved
- confidence 80%:
  - the rule author may prefer a dedicated dir name for local tools (e.g. `src/.local/`) over `src/utils/` + a build exclude; that is a rename of one path in three templates and the bad-practice regex
  - `src/utils/` also matches where 2 of 3 hand copies already sit, so it minimizes the converge
- where: `.agent/repo=.this/role=any/briefs/rule.forbid.test-assets-in-src.md` (`.the third class`)
- verdict: option b overruled by the commander in PR #968 review — the util ships at `src/infra/useKeyrack.prep.ts` (F1), and the build drops every `*.prep.ts` (F8)
