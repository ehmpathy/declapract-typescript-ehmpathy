import { given, then } from 'test-fns';

import { getAllJestConfigEntries } from './getAllJestConfigEntries';
import { getOneForeignGlobalTeardown } from './getOneForeignGlobalTeardown';

const asEntries = (contents: string) => getAllJestConfigEntries({ contents }) ?? [];

/**
 * .what = the read of a repo's own jest integration globalTeardown
 * .why  = a null here lets the fix replace the repo's teardown with the autoprune one in silence,
 *         and a seed the repo's setup wrote would outlive every run
 * .teeth = read the teardown with the globalSetup owned list and [case3] reddens; drop the
 *          shorthand branch and [case4] reddens
 */
const TEST_CASES = [
  {
    description: '[case1] no teardown (a template before autoprune)',
    contents: `const config = { globalSetup: './jest.integration.prepare.ts' };\n`,
    output: null,
  },
  {
    description: '[case2] the autoprune teardown the template ships',
    contents: `const config = { globalTeardown: 'test-fns/autoprune.teardown.jest' };\n`,
    output: null,
  },
  {
    description: '[case3] a repo-owned seed cleanup',
    contents: `const config = { globalTeardown: './jest.integration.cleanup.ts' };\n`,
    output: './jest.integration.cleanup.ts',
  },
  {
    description: '[case4] a shorthand key',
    contents: `const globalTeardown = './jest.cleanup.ts';\nconst config = { globalTeardown };\n`,
    output: 'globalTeardown',
  },
  {
    description: '[case5] the prepare file named as a teardown is no owned teardown',
    contents: `const config = { globalTeardown: './jest.integration.prepare.ts' };\n`,
    output: './jest.integration.prepare.ts',
  },
];

describe('getOneForeignGlobalTeardown', () => {
  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      then(`it reads ${JSON.stringify(thisCase.output)}`, () => {
        expect(
          getOneForeignGlobalTeardown({ entries: asEntries(thisCase.contents) }),
        ).toEqual(thisCase.output);
      });
    }),
  );
});
