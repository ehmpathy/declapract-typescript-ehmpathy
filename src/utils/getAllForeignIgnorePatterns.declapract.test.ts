import { given, then } from 'test-fns';

import { getAllForeignIgnorePatterns } from './getAllForeignIgnorePatterns';
import { getAllJestConfigEntries } from './getAllJestConfigEntries';

const asEntries = (contents: string) => getAllJestConfigEntries({ contents }) ?? [];

/**
 * .what = the read of the testPathIgnorePatterns entries a repo added to its integration config
 * .why  = [#829][#849] an entry the template drops lets a suite run on ci with no credential, red; a
 *         past template entry read as foreign would halt every older repo on its first upgrade
 * .teeth = drop the shipped-before list and [case3] reddens; read a non-literal value as empty and
 *          [case6] reddens
 */
const DECLARED = [
  'const config = {',
  "  testPathIgnorePatterns: ['/node_modules/', `${rootDirPattern}/\\\\.temp/`, ...excludes],",
  '};',
].join('\n');

const TEST_CASES = [
  {
    description: '[case1] the declared template itself',
    contents: DECLARED,
    output: [],
  },
  {
    description: '[case2] no testPathIgnorePatterns at all (a pre-#693 config)',
    contents: `const config = { testMatch: ['**/*.integration.test.ts'] };\n`,
    output: [],
  },
  {
    description: '[case3] the #693 template entries',
    contents: `const config = { testPathIgnorePatterns: ['/node_modules/', '/.agent/'] };\n`,
    output: [],
  },
  {
    description: '[case4] a repo-added live-api suite',
    contents: `const config = {\n  testPathIgnorePatterns: [\n    '/node_modules/',\n    '/src/contract/.*real',\n  ],\n};\n`,
    output: ["'/src/contract/.*real'"],
  },
  {
    description: '[case5] an entry whose pattern has a comma and a bracket',
    contents: `const config = { testPathIgnorePatterns: ['/node_modules/', '/a[,]b/'] };\n`,
    output: ["'/a[,]b/'"],
  },
  {
    description: '[case6] a value that is no array literal',
    contents: `const config = { testPathIgnorePatterns: ignoresOfRepo };\n`,
    output: ['testPathIgnorePatterns'],
  },
  {
    description: '[case7] a commented-out added entry',
    contents: `const config = {\n  testPathIgnorePatterns: [\n    '/node_modules/',\n    // '/src/contract/.*real',\n  ],\n};\n`,
    output: [],
  },
  {
    description: '[case8] the template entries, double-quoted by a repo formatter',
    contents: `const config = { testPathIgnorePatterns: ["/node_modules/", "/.agent/"] };\n`,
    output: [],
  },
];

describe('getAllForeignIgnorePatterns', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      then(`it reads ${JSON.stringify(thisCase.output)}`, () => {
        expect(
          getAllForeignIgnorePatterns({
            entries: asEntries(thisCase.contents),
            entriesDeclared: asEntries(DECLARED),
          }),
        ).toEqual(thisCase.output);
      });
    }),
  );
});
