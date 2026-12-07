import { getError, given, then, when } from 'test-fns';

import { check, fix } from './*.ts.declapract';

// .note (rule.forbid.as-cast, option a — documented): the declapract context arg is a partial
// mock; check/fix read only `relativeFilePath`. the cast asserts that partial to the full type,
// the repo-wide test idiom; the removal path is a declapract-exported context test-factory.
const asContext = (input: { relativeFilePath: string }) => input as any;

/**
 * .what = clamps #734: the converge selects each `useKeyrack` copy other than
 *         `src/infra/useKeyrack.prep.ts` and each
 *         import of one, and leaves all else as written
 * .teeth = widen the copy predicate past one dir and [case4] reddens; drop the repoint and
 *          [case2] reddens; drop the alias branch and [case3] reddens
 */
describe('usekeyrack-outside-src-infra', () => {
  given('[case1] a useKeyrack copy other than the practice copy', () => {
    const COPIES = [
      'src/.test/useKeyrack.ts',
      'src/infra/useKeyrack.ts',
      'src/utils/useKeyrack.ts',
    ];

    COPIES.forEach((relativeFilePath) =>
      when(`[t0] the copy is ${relativeFilePath}`, () => {
        then('check flags it', () => {
          expect(
            check('export const useKeyrack = () => {};', asContext({ relativeFilePath })),
          ).toBeUndefined();
        });

        then('fix removes it', () => {
          expect(
            fix('export const useKeyrack = () => {};', asContext({ relativeFilePath })),
          ).toEqual({ contents: null });
        });
      }),
    );
  });

  given('[case2] a file that imports a copy by a relative path', () => {
    const TEST_CASES = [
      {
        description: 'a command under src/contract/commands imports the src/infra copy',
        given: {
          relativeFilePath: 'src/contract/commands/setInvoiceIssued.ts',
          contents: "import { useKeyrack } from '../../infra/useKeyrack';\n",
        },
        expect: {
          contents: "import { useKeyrack } from '../../infra/useKeyrack.prep';\n",
        },
      },
      {
        description: 'a consumer-local test beside the old practice copy',
        given: {
          relativeFilePath: 'src/.test/useKeyrack.test.ts',
          contents: "import { useKeyrack } from './useKeyrack';\n",
        },
        expect: {
          contents: "import { useKeyrack } from '../infra/useKeyrack.prep';\n",
        },
      },
      {
        description: 'a test beside the hand copy at src/infra',
        given: {
          relativeFilePath: 'src/infra/useKeyrack.test.ts',
          contents: "import { type ExecUtf8, useKeyrack } from './useKeyrack';\n",
        },
        expect: {
          contents: "import { type ExecUtf8, useKeyrack } from './useKeyrack.prep';\n",
        },
      },
    ];

    TEST_CASES.forEach((thisCase) =>
      when(`[t0] ${thisCase.description}`, () => {
        const context = asContext({ relativeFilePath: thisCase.given.relativeFilePath });

        then('check flags it', () => {
          expect(check(thisCase.given.contents, context)).toBeUndefined();
        });

        then('fix repoints the import at src/infra/useKeyrack.prep', () => {
          expect(fix(thisCase.given.contents, context)).toEqual(thisCase.expect);
        });

        then('a second fix changes naught', () => {
          expect(fix(thisCase.expect.contents, context)).toEqual(thisCase.expect);
        });
      }),
    );
  });

  given('[case3] a file that imports a copy by the src alias', () => {
    const TEST_CASES = [
      {
        description: 'the @/src/ alias',
        given: "import { useKeyrack } from '@/src/infra/useKeyrack';\n",
        expect: "import { useKeyrack } from '@/src/infra/useKeyrack.prep';\n",
      },
      {
        description: 'the legacy @src/ alias, keyrack path repointed, alias form kept',
        given: 'import { useKeyrack } from "@src/infra/useKeyrack";\n',
        expect: 'import { useKeyrack } from "@src/infra/useKeyrack.prep";\n',
      },
    ];

    TEST_CASES.forEach((thisCase) =>
      when(`[t0] ${thisCase.description}`, () => {
        const context = asContext({ relativeFilePath: 'src/contract/commands/getInvoices.ts' });

        then('fix repoints it and keeps the alias form', () => {
          expect(fix(thisCase.given, context)).toEqual({ contents: thisCase.expect });
        });
      }),
    );
  });

  given('[case4] a file the converge leaves alone', () => {
    const TEST_CASES = [
      {
        description: 'the practice copy itself',
        relativeFilePath: 'src/infra/useKeyrack.prep.ts',
        contents: 'export const useKeyrack = () => {};\n',
      },
      {
        description: 'a command that imports the practice copy',
        relativeFilePath: 'src/contract/commands/setProspectsAsExpired.ts',
        contents: "import { useKeyrack } from '@/src/infra/useKeyrack.prep';\n",
      },
      {
        description: "rhachet's own util two dirs deep",
        relativeFilePath: 'src/.test/infra/useKeyrack.ts',
        contents: 'export const useKeyrack = (): void => {};\n',
      },
      {
        description: 'a test that imports a copy two dirs deep',
        relativeFilePath: 'src/.test/infra/useKeyrack.test.ts',
        contents: "import { useKeyrack } from './useKeyrack';\n",
      },
      {
        description: 'a package specifier that ends in useKeyrack',
        relativeFilePath: 'src/contract/commands/getInvoices.ts',
        contents: "import { useKeyrack } from 'some-pkg/useKeyrack';\n",
      },
    ];

    TEST_CASES.forEach((thisCase) =>
      when(`[t0] ${thisCase.description}`, () => {
        then('check does not flag it', async () => {
          const error = await getError(() =>
            check(thisCase.contents, asContext({ relativeFilePath: thisCase.relativeFilePath })),
          );
          expect(error.message).toContain('does not match bad practice');
        });
      }),
    );
  });

  given('[case5] a file under a deprecated dir a peer move relocates', () => {
    when('[t0] check runs this pass', () => {
      then('it defers to the peer move', async () => {
        const error = await getError(() =>
          check(
            "import { useKeyrack } from '../infra/useKeyrack';\n",
            asContext({ relativeFilePath: 'src/logic/getInvoices.ts' }),
          ),
        );
        expect(error.message).toContain('deferred to peer dir-move');
      });
    });
  });
});
