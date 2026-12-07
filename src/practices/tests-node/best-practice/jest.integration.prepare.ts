import autopruneSetup from 'test-fns/autoprune.setup.jest';

import { useKeyrack } from './src/infra/useKeyrack.prep';
import { useWakeOfLivedb } from './src/.test/useWakeOfLivedb';

/**
 * .what = jest globalSetup for the integration suite; runs once, before jest forks its workers
 * .why  = jest allows one globalSetup, so it composes all three, in order:
 *         - wake the shared livedb, so the first query does not cold-start past the timeout
 *         - source keyrack once for the run, after the wake, so its creds never reach the wake
 *         - autoprune, with `globalConfig` forwarded unchanged
 * .note = imports are relative: a globalSetup loads before jest's `@/` alias exists
 */
// biome-ignore lint/style/noDefaultExport: jest globalSetup api requires default export
export default async (globalConfig: { globalTeardown?: string | null }): Promise<void> => {
  // the wake TARGET is always the prep cluster: a test-access AND a prep-access suite both fan out
  // to the shared prep peer fleet, so 'prep' is the one cluster either access reaches; only prod
  // is self-contained and never woken.
  await useWakeOfLivedb({ env: 'prep', reaches: 'via-tunnel' });

  // source the test-access credentials once for the run; useKeyrack bars the ec2 metadata
  // service under declared aws auth, so the instance role cannot stand in
  useKeyrack({ env: 'test' });

  await autopruneSetup(globalConfig);
};
