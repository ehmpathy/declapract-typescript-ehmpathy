import type { JestConfigEntry } from './getAllJestConfigEntries';
import { getOneForeignJestHook } from './getOneForeignJestHook';

/**
 * .what = the globalSetup values a jest integration config may carry without a repo file lost
 * .why  = the practice's own prepare file, and the bare autoprune setup the template once shipped
 *         (which the prepare file composes, so its replacement drops no repo-owned setup)
 */
const GLOBAL_SETUP_OWNED = [
  'jest.integration.prepare.ts',
  'jest.integration.prepare',
  'test-fns/autoprune.setup.jest',
];

/**
 * .what = the `globalSetup` a repo's integration config points at, when it is not the practice's
 * .why  = jest allows ONE globalSetup, and the template sets it to `./jest.integration.prepare.ts`;
 *         a repo's own setup file would be replaced in silence, and its wake or seed would stop
 *         (#821). a value that cannot be read is returned as written, never dropped
 */
export const getOneForeignGlobalSetup = (input: {
  entries: JestConfigEntry[];
}): string | null =>
  getOneForeignJestHook({
    entries: input.entries,
    key: 'globalSetup',
    owned: GLOBAL_SETUP_OWNED,
  });
