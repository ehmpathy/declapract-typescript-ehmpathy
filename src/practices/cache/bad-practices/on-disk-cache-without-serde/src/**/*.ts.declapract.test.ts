import { given, then, when } from 'test-fns';
import * as declaration from './*.ts.declapract';

const { check } = declaration;

const WITHOUT_SERDE = `import { createCache } from 'simple-on-disk-cache';
import { withSimpleCacheAsync } from 'with-simple-cache';

const cache = createCache({ directory: { mounted: { path: '/tmp/cache' } } });

export const getWaveReport = withSimpleCacheAsync(
  async ({ beach }: { beach: string }) => ({ beach, height: 3 }),
  { cache },
);
`;

const WITH_SERDE = `import { createCache } from 'simple-on-disk-cache';
import { withSimpleCacheAsync } from 'with-simple-cache';

const cache = createCache({ directory: { mounted: { path: '/tmp/cache' } } });

export const getWaveReport = withSimpleCacheAsync(
  async ({ beach }: { beach: string }) => ({ beach, height: 3 }),
  {
    cache,
    serialize: { value: async (value) => JSON.stringify(value) },
    deserialize: { value: async (value) => JSON.parse(value) },
  },
);
`;

describe('cache on-disk-cache-without-serde src files (#830)', () => {
  given('[#830][case1] an on-disk withSimpleCacheAsync with no explicit serde', () => {
    then('the check flags it', () => {
      expect(() => check(WITHOUT_SERDE, {} as any)).not.toThrow();
    });

    then('it exports no fix, so declapract plans FIX_MANUAL', () => {
      expect('fix' in declaration).toBe(false);
    });
  });

  given('[#830][case2] an on-disk withSimpleCacheAsync with an explicit deserialize', () => {
    then('the check skips it', () => {
      expect(() => check(WITH_SERDE, {} as any)).toThrow(
        'does not match bad practice',
      );
    });
  });

  given('[#830][case3] a withSimpleCacheAsync over a cache that is not on disk', () => {
    then('the check skips it', () => {
      const contents = `import { createCache } from 'simple-in-memory-cache';
import { withSimpleCacheAsync } from 'with-simple-cache';
export const get = withSimpleCacheAsync(async () => 1, { cache: createCache() });
`;
      expect(() => check(contents, {} as any)).toThrow(
        'does not match bad practice',
      );
    });
  });

  given('[#830][case4] a file that imports the on-disk cache but never calls withSimpleCacheAsync', () => {
    then('the check skips it', () => {
      const contents = `import { createCache } from 'simple-on-disk-cache';
export const cache = createCache({ directory: { mounted: { path: '/tmp' } } });
`;
      expect(() => check(contents, {} as any)).toThrow(
        'does not match bad practice',
      );
    });
  });

  given('[#830][case5] one call with serde and one without, on a typed call', () => {
    when('the file has a typed call with no deserialize', () => {
      then('the check flags it', () => {
        const contents = `${WITH_SERDE}
export const getTide = withSimpleCacheAsync<Tide>(
  async () => ({ level: 1 }),
  { cache },
);
`;
        expect(() => check(contents, {} as any)).not.toThrow();
      });
    });
  });
});
