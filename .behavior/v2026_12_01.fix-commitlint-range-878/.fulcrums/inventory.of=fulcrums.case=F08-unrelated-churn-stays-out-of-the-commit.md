# F08 — the dependency bumps and agent files in the tree stay out of the commit

- **fork:** the tree carries edits this route did not make: `rhachet` and role package bumps in `package.json`, a self-referential `declapract-typescript-ehmpathy` dev dependency, `pnpm-lock.yaml`, and `.agent/.actors/**` files. they were present before the first edit of this route
  - (a) commit them with the range fix
  - (b) leave them out of the commit, and flag them to the director
  - (c) revert them
- **taken:** (b)
- **why:**
  - they are not part of the wish, and a reader of the commit could not tell the range fix from the upgrade
  - they are not this route's to revert: they came with the worktree, and the director or the grove may own them
  - the commit stages only the files the range fix touches; the root `package.json` joins it with the `test:commits` line alone
- **rework:** clean. a commit that stays local is undone by a reset, and none was pushed
- **confidence 75%, why not higher:** the root `package.json` mixes the range-fix line with the bumps, and a line-level stage needs care to keep the bumps out
- **where:** `package.json` · `pnpm-lock.yaml` · `.agent/.actors/**`
- **verdict:** ruled by the director: take (a). the order of the commander (bulletin `rhachet-upgrade-rides-in-the-first-tree`) is that the first tree to bump rhachet commits that bump in its own pull: `package.json`, `pnpm-lock.yaml`, `.husky`, `.agent`, and `.claude` settings. so the bump is staged at the done gate, whole files, with no hunk-level split. two commits where whole files allow (the range fix, then the bump), else one. the pull body names one line: the self-referential `declapract-typescript-ehmpathy` dev dependency, and where it came from
