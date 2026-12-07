# F1 · `useKeyrack` ships at `src/utils/useKeyrack.ts`

- fork: `src/utils/useKeyrack.ts` · `src/infra/useKeyrack.ts` (issue #734's "e.g.") · `src/utils/keyrack/useKeyrack.ts`
- taken: `src/utils/useKeyrack.ts`
  - 3 of 4 hand copies outside `.test/` already sit there (svc-jobs, svc-chat, svc-gateway); only svc-protools uses `src/infra/`
  - every practice that ships a runtime util ships it under `src/utils/` (config, environment, logger, database); none ship under `src/infra/`
  - a one-file util sits flat in `src/utils/`, as `environment.ts` and `logger.ts` do
  - ⇒ for 3 of 4 hand copies the converge is an overwrite in place, with zero import change
- rework: clean — a path rename in one template plus the import strings that cite it
- confidence 88%: `src/infra/` is the layer the dir-structure readme names for adapters, and a reviewer could read keyrack as one
- where: `src/practices/tests-node/best-practice/src/utils/useKeyrack.ts`
- verdict: overruled by the commander in PR #968 review — ships at `src/infra/useKeyrack.prep.ts`; `src/infra/` is a declared dir and `useKeyrack` is an infra boundary. the converge removes a hand copy at `src/utils/` or `src/infra/` and repoints its importers
