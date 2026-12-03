import { given, then } from 'test-fns';

import { getAllForeignConfigKeys } from './getAllForeignConfigKeys';

/**
 * .what = the read of the top-level keys a repo added to its jest integration config
 * .why  = the template is rewritten whole, so a repo's own key would drop in silence and its suite
 *         would change behavior (the #821 #829 #849 class); a key a past template set, read as
 *         foreign, would halt every older repo on its first upgrade
 * .teeth = drop the shipped-before list and [case2] reddens; read an unreadable config as empty and
 *          [case6] reddens
 */
const DECLARED = [
  'const config: Config = {',
  '  verbose: true,',
  "  testEnvironment: 'node',",
  "  globalSetup: './jest.integration.prepare.ts',",
  '};',
].join('\n');

const TEST_CASES = [
  {
    description: '[case1] the declared template itself',
    contents: DECLARED,
    output: [],
  },
  {
    description: '[case2] a pre-autoprune template, with setupFiles and a CI-gated maxWorkers',
    contents: `const config: Config = {\n  verbose: true,\n  setupFiles: ['core-js'],\n  maxWorkers: process.env.CI ? undefined : '50%',\n};\n`,
    output: [],
  },
  {
    description: '[case3] a repo-added testTimeout and snapshotSerializers',
    contents: `const config: Config = {\n  verbose: true,\n  testTimeout: 90000,\n  snapshotSerializers: ['jest-serializer-path'],\n};\n`,
    output: ['testTimeout', 'snapshotSerializers'],
  },
  {
    description: '[case4] a nested object whose inner keys are no top-level keys',
    contents: `const config: Config = {\n  moduleNameMapper: { '^@/(.*)$': '<rootDir>/$1', testTimeout: 'x' },\n};\n`,
    output: [],
  },
  {
    description: '[case5] a spread brings keys that cannot be read',
    contents: `const config: Config = {\n  ...configOfBase,\n  verbose: true,\n};\n`,
    output: ['...configOfBase'],
  },
  {
    description: '[case6] a config whose object is no literal',
    contents: `const config: Config = genConfig({ kind: 'integration' });\n`,
    output: ['config'],
  },
  {
    description: '[case7] a commented-out added key',
    contents: `const config: Config = {\n  verbose: true,\n  // testTimeout: 90000,\n};\n`,
    output: [],
  },
];

describe('getAllForeignConfigKeys', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      then(`it reads ${JSON.stringify(thisCase.output)}`, () => {
        expect(
          getAllForeignConfigKeys({
            contents: thisCase.contents,
            declared: DECLARED,
          }),
        ).toEqual(thisCase.output);
      });
    }),
  );
});
