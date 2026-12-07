import { given, then, when } from 'test-fns';

import { isUseKeyrackOutsideSrcInfra } from './isUseKeyrackOutsideSrcInfra';

const TEST_CASES = [
  { description: 'the old practice path, a file', given: 'src/.test/useKeyrack.ts', expect: true },
  { description: 'the old practice path, a resolved specifier', given: 'src/.test/useKeyrack', expect: true },
  { description: 'a hand copy one dir deep', given: 'src/infra/useKeyrack.ts', expect: true },
  { description: 'a hand copy at src/utils', given: 'src/utils/useKeyrack.ts', expect: true },
  { description: 'the practice path, a file', given: 'src/infra/useKeyrack.prep.ts', expect: false },
  { description: 'the practice path, a resolved specifier', given: 'src/infra/useKeyrack.prep', expect: false },
  { description: 'a prep copy in another dir', given: 'src/utils/useKeyrack.prep.ts', expect: true },
  { description: 'a copy two dirs deep (rhachet own util)', given: 'src/.test/infra/useKeyrack.ts', expect: false },
  { description: 'a template inside a practice tree', given: 'src/practices/tests-node/best-practice/src/infra/useKeyrack.prep.ts', expect: false },
  { description: 'a copy at the src root', given: 'src/useKeyrack.ts', expect: false },
  { description: 'a copy outside src', given: 'infra/useKeyrack.ts', expect: false },
  { description: 'a longer module name', given: 'src/infra/useKeyrackForAcceptance.ts', expect: false },
  { description: 'the local test beside a copy', given: 'src/.test/useKeyrack.test.ts', expect: false },
];

describe('isUseKeyrackOutsideSrcInfra', () => {
  TEST_CASES.forEach((thisCase) =>
    given(`[case] ${thisCase.description}`, () => {
      when('[t0] the path is checked', () => {
        then(`it answers ${thisCase.expect}`, () => {
          expect(isUseKeyrackOutsideSrcInfra({ path: thisCase.given })).toEqual(thisCase.expect);
        });
      });
    }),
  );
});
