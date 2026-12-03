import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { ConstraintError } from 'helpful-errors';
import autopruneSetup from 'test-fns/autoprune.setup.jest';

import { useKeyrack } from './src/.test/useKeyrack';
import { useWakeOfLivedb } from './src/.test/useWakeOfLivedb';

/**
 * .what = jest globalSetup for the integration suite — runs once, in the main process, before
 *         jest forks its workers.
 * .why =
 *   - COMPOSES three setups that each need this one hook: the livedb wake (resume the shared
 *     aurora-serverless cluster so the first query does not cold-start past the timeout), the
 *     keyrack source (credentials for test access), and test-fns autoprune (mint this run's id
 *     BEFORE the first fork, so genTempDir dirs are reclaimed). jest allows ONE globalSetup, so a
 *     service that needs all three must compose them here rather than pick one — a bare
 *     `globalSetup: 'test-fns/autoprune.setup.jest'` (the shipped default) leaves the db un-woken,
 *     and a bare wake setup drops autoprune (every dir stamped, none reclaimed — the
 *     half-wired state).
 *   - the wake runs FIRST (best-effort, self-gated on a declared db tunnel — a no-op for a
 *     service that reaches no cluster), THEN keyrack, THEN the repo's own setup, if it has one,
 *     THEN autoprune mints the run id. keyrack
 *     after the wake, so the test-access creds never leak into the `rhx use.rds.capacity --env
 *     prep` call the wake makes.
 *   - keyrack is sourced ONCE per run here, not once per suite file in the env file (~25s each).
 *     jest forks its workers after globalSetup, so each worker inherits the env it sets.
 *   - `globalConfig` is FORWARDED to autoprune unchanged: test-fns reads its `globalTeardown`
 *     slot to detect the half-wired state, and a dropped/defaulted arg would falsely accuse a
 *     correctly-wired consumer (see test-fns autoprune.setup.jest .note).
 * .note = each util is imported by RELATIVE path, never the `@/` alias — a globalSetup is
 *         loaded by node's plain require BEFORE jest's moduleNameMapper exists, so `@/` here
 *         fails with `Cannot find module` and kills the run at startup (the same trap test-fns'
 *         own autoprune.setup.jest documents).
 */
// biome-ignore lint/style/noDefaultExport: jest globalSetup api requires default export
export default async (globalConfig: { globalTeardown?: string | null }): Promise<void> => {
  // the wake TARGET is always the prep cluster: a test-access AND a prep-access suite both fan out
  // to the shared prep peer fleet, so 'prep' is
  // the one cluster either access reaches; only prod is self-contained and never woken.
  await useWakeOfLivedb({ env: 'prep', reaches: 'via-tunnel' });

  // source the test-access credentials once for the run; useKeyrack bars the ec2 metadata
  // service under declared aws auth, so the instance role cannot stand in
  useKeyrack({ env: 'test' });

  // the repo-local prepare seam: an optional `jest.integration.prepare.repo.ts` beside this file,
  // which default-exports the repo's own async setup (a seed, a wake of its own). this template is
  // rewritten on upgrade, so a repo keeps its setup in that file, which the practice never writes.
  // it runs after keyrack, so it has the test-access creds. no-op when the file is absent
  const repoPreparePath = join(__dirname, 'jest.integration.prepare.repo.ts');
  if (existsSync(repoPreparePath)) {
    const repoPrepareLoaded = require(repoPreparePath);
    const repoPrepare: unknown = repoPrepareLoaded.default ?? repoPrepareLoaded;
    if (typeof repoPrepare !== 'function')
      throw new ConstraintError('jest.integration.prepare.repo.ts must default-export an async setup function', {
        repoPreparePath,
        hint: 'e.g. export default async (): Promise<void> => { await seedFixtures(); };',
      });
    await repoPrepare(globalConfig);
  }

  await autopruneSetup(globalConfig);
};
