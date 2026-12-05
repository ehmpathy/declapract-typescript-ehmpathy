# F3 · a bare `useKeyrack()` keeps `ACCESS ?? 'test'`

- fork: keep the practice default `test` · adopt the hand copies' `prep` (svc-jobs, svc-chat, svc-gateway)
- taken: `test`
  - the practice copy is the contract 17 repos already run; a default flip there changes every jest prepare that omits `env`
  - a bare operator call that lands on `test` touches no live data; one that lands on `prep` does — `rule.require.safe-by-default`
  - operator commands are documented as `ACCESS=prod npx tsx …`, so the live target is named at the call
- rework: clean — one literal
- confidence 75%: svc-jobs's 9 bare `useKeyrack()` callers (5 commands, 2 vitals, `connection.config.js`, the acceptance env) silently change from `prep` to `test` when `ACCESS` is unset
- the `test` default is safe only with `ACCESS` pinned to it; unpinned, sdk-environment can infer `prep` (#917). F6 pins it
- where: `useKeyrack`'s `env` default; the yield names the shift so the release note can carry it
