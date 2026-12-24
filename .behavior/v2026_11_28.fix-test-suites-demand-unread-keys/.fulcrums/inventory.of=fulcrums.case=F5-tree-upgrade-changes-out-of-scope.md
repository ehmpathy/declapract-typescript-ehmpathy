# F5: the tree's rhachet/roles upgrade changes stay out of this pr

## .the fork
the worktree has changes no stone of this route made: `package.json` (rhachet 1.50.1 → 1.54.3, roles bumps, `declapract` 0.13.27, a self devDependency on `declapract-typescript-ehmpathy@0.50.0`, `prepare:rhachet` role list, `upgrade:rhachet`), `pnpm-lock.yaml`, `.husky/check.lockfile.sh` (a pnpm lockfile notice), and the `.agent/.actors/actor.via.repo=ambient/brain/.claude/*` settings.
- (a) leave them in the tree, untouched, and stage only this route's files when the route asks for a commit
- (b) revert them
- (c) ship them in this pr

## .taken
(a). the `.husky/check.lockfile.sh` line matches the husky practice template on `main` byte for byte (`src/practices/husky/best-practice/.husky/check.lockfile.sh:12-13`), so it is the self-apply catch-up, not a hand edit. none of these changes are this wish's work, so (c) smuggles an unrelated upgrade into a fix pr. they are also not mine to discard: they look like a boot-time `rhachet upgrade` by the human or the harness, so (b) could destroy someone's work.

## .rework
clean: a later commit can include or drop them with no change to the fix.

## .confidence
80%. the open part is who made them and whether the director wants them in a separate pr.

## .where
the worktree root; the commit stone, when it comes, stages by path.

## .verdict
open — for the director at the end.
