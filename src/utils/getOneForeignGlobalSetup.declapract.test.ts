import { given, then } from 'test-fns';

import { getAllJestConfigEntries } from './getAllJestConfigEntries';
import { getOneForeignGlobalSetup } from './getOneForeignGlobalSetup';

const asEntries = (contents: string | null) =>
  contents === null ? [] : (getAllJestConfigEntries({ contents }) ?? []);

/**
 * .what = the read of a repo's own jest integration globalSetup (#821)
 * .why  = a null here lets the fix replace the repo's setup in silence; every value whose target the
 *         read cannot see must come back as foreign, never null
 * .teeth = drop the shorthand branch, or read only the same line, and [case4] / [case3] redden
 */
const TEST_CASES = [
  {
    description: '[case1] no config',
    contents: null,
    output: null,
  },
  {
    description: '[case2] the practice prepare file',
    contents: `export default { globalSetup: './jest.integration.prepare.ts' };\n`,
    output: null,
  },
  {
    description: '[case3] a call a formatter broke onto the next line',
    contents: `export default {\n  globalSetup:\n    path.join(__dirname, 'jest.wake.ts'),\n};\n`,
    output: `path.join(__dirname, 'jest.wake.ts')`,
  },
  {
    description: '[case4] a shorthand key',
    contents: `const globalSetup = './jest.wake.ts';\nexport default { globalSetup, testMatch: [] };\n`,
    output: 'globalSetup',
  },
  {
    description: '[case5] a literal a formatter broke onto the next line',
    contents: `export default {\n  globalSetup:\n    './jest.wake.ts',\n};\n`,
    output: './jest.wake.ts',
  },
  {
    description: '[case6] a commented-out foreign setup beside the owned one',
    contents: `export default {\n  // globalSetup: './jest.wake.ts',\n  globalSetup: './jest.integration.prepare.ts',\n};\n`,
    output: null,
  },
];

describe('getOneForeignGlobalSetup', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      then(`it reads ${JSON.stringify(thisCase.output)}`, () => {
        expect(getOneForeignGlobalSetup({ entries: asEntries(thisCase.contents) })).toEqual(
          thisCase.output,
        );
      });
    }),
  );
});
