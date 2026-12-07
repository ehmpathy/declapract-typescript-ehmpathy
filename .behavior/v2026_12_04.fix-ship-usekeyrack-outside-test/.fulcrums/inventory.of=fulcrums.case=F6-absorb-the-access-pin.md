# F6 · this fix absorbs #917's one line: `ACCESS` is pinned on every path, `test` included

- fork: absorb #917 (`processEnv.ACCESS = env`, one clamp) · ship placement alone and leave #917 to its own tree
- taken: absorb
  - the converge newly routes operator commands (svc-jobs: 5 commands, 2 vitals, the connection config) through `useKeyrack`'s default path
  - without the pin, a bare call with `ACCESS` unset sources `test` keyrack and leaves access to sdk-environment's account-alias inference, which reads a shared test account as `prep` (#917, svc-protools defect 10, svc-proknow)
  - so placement alone turns a jest-only defect into an operator-command defect: the case=3 sharp edge would ship unhandled
  - with the pin, a bare call reads test creds AND test config, consistently; it can dial a local testdb, never prep
  - one line, one clamp, in the file this fix moves: safe and clean (`rule.always.fix-forward-under-scouts-honor`)
- rework: clean — one line and its clamp
- confidence 82%: checked — no open pr names #917 (#903 changes no `useKeyrack` file; #904 is the same 813–855 batch), and #917 has no assignee. the pr closes #917 by reference so no crew re-does it; the residual doubt is the commander's scope call
- where: `src/infra/useKeyrack.prep.ts`, the `env !== 'test'` guard on `ACCESS`
