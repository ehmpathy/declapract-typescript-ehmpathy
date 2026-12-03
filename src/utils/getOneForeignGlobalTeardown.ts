import type { JestConfigEntry } from './getAllJestConfigEntries';
import { getOneForeignJestHook } from './getOneForeignJestHook';

/**
 * .what = the globalTeardown values a jest integration config may carry without a repo file lost
 * .why  = the autoprune teardown is the one every template revision that set the key has shipped
 */
const GLOBAL_TEARDOWN_OWNED = ['test-fns/autoprune.teardown.jest'];

/**
 * .what = the `globalTeardown` a repo's integration config points at, when it is not the practice's
 * .why  = jest allows ONE globalTeardown, and the template sets it to the autoprune teardown; a
 *         repo's own teardown (a seed cleanup) would be replaced in silence, and its data would
 *         outlive the run. a value that cannot be read is returned as written, never dropped
 */
export const getOneForeignGlobalTeardown = (input: {
  entries: JestConfigEntry[];
}): string | null =>
  getOneForeignJestHook({
    entries: input.entries,
    key: 'globalTeardown',
    owned: GLOBAL_TEARDOWN_OWNED,
  });
