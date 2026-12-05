# F7 · the connection config inherits `useKeyrack`'s strict keyrack sweep

- fork: call `useKeyrack()` bare in `connection.config.js`, and accept the open strict-sweep defect there too · guard the call in the template (skip when `AWS_ACCESS_KEY_ID` is set) · leave the connection config uncalled
- taken: call it bare
  - the wish asks that the template call it; svc-jobs, the reference, does
  - under `rhx provision.database`, the skill exports `ACCESS="$ENV"` and aws creds first (`provision.database.sh:382-390`), so a bare call reads the right access
  - a guard in the template is a scattered guard over `useKeyrack`'s own order (`rule.forbid.scattered-invariant-guards`); the cause sits in `useKeyrack`
- the cost: under declared aws auth, `useKeyrack` sources keyrack `strict` before its static-creds return. a strict source halts on any unfilled role key, even one no provision reads (#938, #949, #955). svc-jobs' hand copy always ran `lenient`, so a local provision there can newly halt
- rework: clean — one line in the template, or the cause fix in #938
- confidence 70%: a crew that hits the halt reads a keyrack error, not a schema error, and may not link it to this upgrade
- where: `persist-with-rds/best-practice/provision/schema/connection.config.js`
