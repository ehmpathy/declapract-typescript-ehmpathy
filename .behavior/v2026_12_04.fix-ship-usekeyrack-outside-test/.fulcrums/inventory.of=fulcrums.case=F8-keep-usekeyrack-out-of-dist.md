# F8 · `src/utils/useKeyrack.ts` stays out of `dist/` via one `tsconfig.build.json` exclude

- fork: add `"src/utils/useKeyrack.ts"` to the `typescript-node` `tsconfig.build.json` exclude list · let the build compile it
- taken: exclude it
  - today `useKeyrack` sits under `src/.test/`, which the build excludes (`**/.test/**/*`), so it never reached `dist/`
  - at `src/utils/`, every adopter's build would compile it; an npm package would publish `dist/utils/useKeyrack.js`, which requires `rhachet/keyrack`, a devDependency its consumers do not install
  - no caller needs the build: commands run via `tsx`, the connection config via `esbuild-register`, jest via its own transform — each from `src/`
  - the exclude restores the build boundary the old path gave for free
- rework: clean — one line in one template
- confidence 72%:
  - an `exclude` only drops a root; a handler that imports the file still compiles it in. this keeps the norm clean (0 of 20 handlers import it), not the edge — the edge is the dream's lint
  - `tsconfig.build.json` is an `EQUALS` template, so every adopter's file gains the line on its next upgrade
- where: `src/practices/typescript-node/best-practice/tsconfig.build.json`
- verdict: overruled by the commander in PR #968 review — the build drops every `*.prep.ts`; `tsconfig.build.json` excludes `"**/*.prep.ts"` the way it excludes `"**/*.test.ts"`, and no per-file line remains. the file ships at `src/infra/useKeyrack.prep.ts`
