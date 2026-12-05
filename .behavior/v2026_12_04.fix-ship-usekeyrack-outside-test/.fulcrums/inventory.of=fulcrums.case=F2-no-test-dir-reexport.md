# F2 · `src/.test/useKeyrack.ts` is removed; no re-export left

- fork: delete the old file and repoint every import · keep it as a one-line re-export (issue #734's ask)
- taken: delete + repoint
  - a re-export is an export forwarder, which `rule.forbid.barrel-exports` forbids
  - a second path to one impl invites a second impl at that path; the wish asks for no second copy left
- rework: clean — the re-export is one file, and could be added back alone
- confidence 80%: a consumer-local test at `src/.test/useKeyrack.test.ts` (app-storefronts-web) imports `./useKeyrack`; the repoint must reach it, or it breaks
- where: a `tests-node` bad-practice over `src/.test/useKeyrack.ts`, and an import rewrite over `**/*.ts`
