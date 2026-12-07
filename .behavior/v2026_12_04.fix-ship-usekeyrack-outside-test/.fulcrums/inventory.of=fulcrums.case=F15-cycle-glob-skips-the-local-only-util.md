# F15 · the emitted cycle check skips `useKeyrack` by name, never through `.dpdmrc.yaml`

- fork: add a `.dpdmrc.yaml` exclude for the packages the util pulls in · name the util in the cycle glob · keep the new cycles
- taken: name the util in the glob, `'src/**/!(*.test|useKeyrack).ts'`
  - cause: the old glob skipped `src/.test/` as a dot-dir; at `src/utils/` the util joins the scan, and dpdm follows its `rhachet/keyrack` imports into `declastruct-aws` and `@aws-sdk/*`; six `typecheckBestPracticeTemplates` cases read the new cycles
  - the util is local-only and never ships, so a cycle in its imports is no cycle a consumer meets
  - a `.dpdmrc.yaml` exclude is the wrong lever: the org policy forbids a `node_modules` entry, and the cycles are in packages other files may import
  - to keep the new cycles would hand every adopter a changed cycle report on first apply
- rework: clean — the glob is one string in one package.json, with its snapshots
- confidence 80%, low because the glob names one file; a second local-only util would extend it
- where: `src/practices/lint/best-practice/package.json`
- verdict: overruled by the commander in PR #968 review — the cycle glob is `'src/**/!(*.test|*.prep).ts'`, which skips every `*.prep.ts` by suffix and names no file; the util ships at `src/infra/useKeyrack.prep.ts`
