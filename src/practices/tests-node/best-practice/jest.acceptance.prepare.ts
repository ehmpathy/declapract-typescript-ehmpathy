import autopruneSetup from 'test-fns/autoprune.setup.jest';

import { getOneKeyrackEnvForAcceptance, useKeyrack } from './src/infra/useKeyrack.prep';
import { useWakeOfLivedb } from './src/.test/useWakeOfLivedb';

/**
 * .what = jest globalSetup for the acceptance suite; runs once, before jest forks its workers
 * .why  = jest allows one globalSetup, so it composes all three, in order:
 *         - name the run's access, or stop with the fix
 *         - wake the shared livedb, so the first query does not cold-start past the timeout
 *         - source keyrack once for the run, after the wake, so its creds never reach the wake
 *         - autoprune, with `globalConfig` forwarded unchanged
 * .note = imports are relative: a globalSetup loads before jest's `@/` alias exists
 */
// biome-ignore lint/style/noDefaultExport: jest globalSetup api requires default export
export default async (globalConfig: { globalTeardown?: string | null }): Promise<void> => {
  // name the target access, or stop with the fix
  const access = getOneKeyrackEnvForAcceptance({ env: process.env });

  // the wake TARGET is always the prep cluster: a test-access AND a prep-access suite both fan out
  // to the shared prep peer fleet, so 'prep' is the one cluster either access reaches; only prod
  // is self-contained and never woken.
  await useWakeOfLivedb({ env: 'prep', reaches: 'via-tunnel' });

  // source the credentials for the run's access once for the run; `strict` fails fast if keyrack
  // is locked or a key is absent
  useKeyrack({ env: access, mode: 'strict' });

  await autopruneSetup(globalConfig);
};
