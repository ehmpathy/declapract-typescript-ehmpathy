import { given, then } from 'test-fns';

import { getAllJestConfigEntries } from './getAllJestConfigEntries';

/**
 * .what = clamps on the one jest config reader the repo-addition guard composes
 * .why  = a text scan read an unterminated list as complete and a commented key as live, so a
 *         repo addition could drop with no flag
 */
describe('getAllJestConfigEntries', () => {
  given('[case1] a config with a key, a list, a shorthand, a spread, and a commented key', () => {
    const contents = [
      "import type { Config } from 'jest';",
      'const base = {};',
      'const globalSetup = "./setup.ts";',
      'const config: Config = {',
      '  ...base,',
      "  verbose: true, // a comment with 'quotes', and a } closer",
      '  // testTimeout: 1000,',
      "  testPathIgnorePatterns: ['/node_modules/', \"/live/\", `${__dirname}/x`],",
      '  globalSetup,',
      '  globalTeardown: null,',
      '};',
      'export default config;',
    ].join('\n');

    then('each live entry is read, with its value as data', () => {
      expect(getAllJestConfigEntries({ contents })).toEqual([
        { key: '...base', value: { kind: 'expression', text: '...base' } },
        { key: 'verbose', value: { kind: 'expression', text: 'true' } },
        {
          key: 'testPathIgnorePatterns',
          value: {
            kind: 'array',
            entries: [
              { kind: 'string', value: '/node_modules/' },
              { kind: 'string', value: '/live/' },
              { kind: 'expression', text: '`${__dirname}/x`' },
            ],
          },
        },
        { key: 'globalSetup', value: { kind: 'expression', text: 'globalSetup' } },
        { key: 'globalTeardown', value: { kind: 'empty' } },
      ]);
    });
  });

  given('[case2] a config whose pattern list is never closed', () => {
    // .teeth = the text scan returned the entries it saw before the end as the whole list
    const contents = [
      'const config = {',
      "  testPathIgnorePatterns: ['/node_modules/', '/live/'",
    ].join('\n');

    then('the parser still reads each entry it can, and no read stops short at a string', () => {
      const entries = getAllJestConfigEntries({ contents });
      const list = entries?.find((entry) => entry.key === 'testPathIgnorePatterns');
      expect(list?.value).toEqual({
        kind: 'array',
        entries: [
          { kind: 'string', value: '/node_modules/' },
          { kind: 'string', value: '/live/' },
        ],
      });
    });
  });

  given('[case3] a file with no `config` object literal', () => {
    then('it reads null, never an empty list', () => {
      expect(
        getAllJestConfigEntries({ contents: 'export default makeConfig();' }),
      ).toBeNull();
      expect(
        getAllJestConfigEntries({ contents: 'const config = makeConfig();' }),
      ).toBeNull();
    });
  });

  given('[case4] a config wrapped in `satisfies`', () => {
    then('the wrapper is peeled', () => {
      expect(
        getAllJestConfigEntries({
          contents: "const config = { preset: 'ts-jest' } satisfies Config;",
        }),
      ).toEqual([{ key: 'preset', value: { kind: 'string', value: 'ts-jest' } }]);
    });
  });
});
