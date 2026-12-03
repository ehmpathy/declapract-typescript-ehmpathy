/// <reference path="./src/.test/assets/test-fns.autoprune.d.ts" />
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { ConstraintError } from 'helpful-errors';
import autopruneSetup from 'test-fns/autoprune.setup.jest';

import { useWakeOfLivedb } from './src/.test/useWakeOfLivedb';

/**
 * .what = jest globalSetup for the expo integration suite — runs once, in the main process, before
 *         jest forks its workers.
 * .why =
 *   - an expo app owns no database, but it reaches one THROUGH its gateway, whose peers query the
 *     shared aurora-serverless cluster. at min-capacity 0 that cluster auto-pauses, so the first
 *     query after a pause cold-starts past the timeout and flakes the suite.
 *   - the wake is `via-gateway`: an expo app has no `config/` dir with a db tunnel to gate on, so
 *     the test kind itself is the signal — an integration run reaches a deployment by construction.
 *   - COMPOSES the wake with test-fns autoprune in jest's ONE globalSetup: wake FIRST (best-effort),
 *     THEN the repo's own setup, if it has one, THEN autoprune mints the run id. `globalConfig` is
 *     FORWARDED to autoprune unchanged, so its half-wired check reads the real `globalTeardown` slot.
 * .note = `useWakeOfLivedb` is imported by RELATIVE path, never the `@/` alias — a globalSetup is
 *         loaded BEFORE jest's moduleNameMapper exists, so `@/` here fails at startup.
 */
// biome-ignore lint/style/noDefaultExport: jest globalSetup api requires default export
export default async (globalConfig: { globalTeardown?: string | null }): Promise<void> => {
  // the wake refuses prod (prod never scales to 0); every other access wakes the prep cluster
  await useWakeOfLivedb({
    env: process.env.ACCESS === 'prod' ? 'prod' : null,
    reaches: 'via-gateway',
  });

  // the repo-local prepare seam: an optional `jest.integration.prepare.repo.ts` beside this file,
  // which default-exports the repo's own async setup. this template is rewritten on upgrade, so a
  // repo keeps its setup in that file, which the practice never writes. no-op when the file is absent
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
