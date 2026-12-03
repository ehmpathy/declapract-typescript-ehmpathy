import type { FileCheckContext, FileFixContext } from 'declapract';
import { getError, given, then, when } from 'test-fns';

import { genOldImportPathsDeclaration } from './genOldImportPathsDeclaration';

/**
 * .what = the old-import-paths check and fix read the same module specifiers
 * .why  = the fix once rewrote every quoted string that named an old dir, so a file with one old
 *         import also had its `fetch('/api/data/users')` repointed at `/api/access/users`
 * .teeth = run the repoint chain over the whole file again and [case1] reddens; check a narrower
 *          specifier set than the fix and [case2] reddens
 * .note = the context is a stand-in: check and fix read only `relativeFilePath`, and the cast is
 *         confined to this one helper (rule.forbid.as-cast)
 */
const { check, fix } = genOldImportPathsDeclaration();
const asContext = <T>(): T =>
  ({ relativeFilePath: 'src/contract/getUsers.ts' }) as unknown as T;

describe('genOldImportPathsDeclaration', () => {
  given('[case1] a file with one old import and a url that names an old dir', () => {
    const contents = [
      "import { daoUser } from '../data/dao/daoUser';",
      "const res = await fetch('/api/data/users');",
      '',
    ].join('\n');

    when('[t0] the fix runs', () => {
      then('the import is repointed, and the url is left as written', async () => {
        const fixed = await fix(contents, asContext<FileFixContext>());
        expect(fixed.contents).toEqual(
          [
            "import { daoUser } from '../access/daos/daoUser';",
            "const res = await fetch('/api/data/users');",
            '',
          ].join('\n'),
        );
      });
    });
  });

  given('[case2] old dirs named by each specifier form', () => {
    const contents = [
      "export * from '../logic/getUser';",
      "import '../services/setup';",
      "const lazy = await import('../__nonpublished_modules__/user');",
      "const legacy = require('../data/clients/sdkStripe');",
      "jest.mock('../data/dao/userDao');",
      '',
    ].join('\n');

    when('[t0] the check runs', () => {
      then('it flags the file', async () => {
        await check(contents, asContext<FileCheckContext>());
      });
    });

    when('[t1] the fix runs', () => {
      then('each specifier is repointed', async () => {
        const fixed = await fix(contents, asContext<FileFixContext>());
        expect(fixed.contents).toEqual(
          [
            "export * from '../domain.operations/getUser';",
            "import '../domain.operations/setup';",
            "const lazy = await import('../_topublish/user');",
            "const legacy = require('../access/sdks/sdkStripe');",
            "jest.mock('../access/daos/userDao');",
            '',
          ].join('\n'),
        );
      });
    });
  });

  given('[case3] a file whose only old dir is in a url', () => {
    const contents = "const res = await fetch('/api/data/users');\n";

    when('[t0] the check runs', () => {
      then('it does not flag the file', async () => {
        const error = await getError(async () =>
          check(contents, asContext<FileCheckContext>()),
        );
        expect(error.message).toEqual('does not match bad practice');
      });
    });
  });

  given('[case6] an importer deep in src, with old dirs at any depth, beside names that only contain one', () => {
    // .teeth = repoint only an old dir that is a direct child of src and the nested `data/` and `logic/` importers stay behind their moved files: [t0] reddens
    // .teeth = match the dir names as text and `metadata/`, `dataset/`, and a path outside src are rewritten: [t1] reddens
    const asContextAt = <T>(): T =>
      ({ relativeFilePath: 'src/domain.operations/a/b.ts' }) as unknown as T;
    const contents = [
      "import { x } from './data/x';",
      "import { parse } from '../../utils/data/parse';",
      "import { charge } from '../payments/logic/charge';",
      "import { daoUser } from '../../data/dao/daoUser';",
      "import { getUser } from '@/src/logic/getUser';",
      "import { y } from '@/src/utils/logic/y';",
      '',
    ].join('\n');
    const unmoved = [
      "import { m } from './metadata/m';",
      "import { set } from '../../utils/dataset/set';",
      "import { seed } from '../../../tools/data/seed';",
      '',
    ].join('\n');

    when('[t0] the fix runs over old dirs at any depth', () => {
      then('each importer follows the movers, which move an old dir at any depth', async () => {
        const fixed = await fix(contents, asContextAt<FileFixContext>());
        expect(fixed.contents).toEqual(
          [
            "import { x } from './access/x';",
            "import { parse } from '../../utils/access/parse';",
            "import { charge } from '../payments/domain.operations/charge';",
            "import { daoUser } from '../../access/daos/daoUser';",
            "import { getUser } from '@/src/domain.operations/getUser';",
            "import { y } from '@/src/utils/domain.operations/y';",
            '',
          ].join('\n'),
        );
      });
    });

    when('[t1] the check runs over names that only contain an old dir, or land outside src', () => {
      then('it does not flag the file', async () => {
        const error = await getError(async () =>
          check(unmoved, asContextAt<FileCheckContext>()),
        );
        expect(error.message).toEqual('does not match bad practice');
      });
    });
  });

  given('[case5] bare barrels in module forms, beside the same text in a comment and a string', () => {
    // .teeth = read the bare barrels by a regex over the file and the comment and the fixture string are rewritten
    const contents = [
      "import { User } from '../domain';",
      "import { Quote } from '@/src/domain';",
      "import { getUser } from '@src/logic/getUser';",
      "// import { User } from '@/src/domain';",
      "const fixture = \"import { User } from '@/src/domain';\";",
      '',
    ].join('\n');

    when('[t0] the fix runs', () => {
      then('each module form is repointed, and the comment and the string are left as written', async () => {
        const fixed = await fix(contents, asContext<FileFixContext>());
        expect(fixed.contents).toEqual(
          [
            "import { User } from '../domain.objects';",
            "import { Quote } from '@/src/domain.objects';",
            "import { getUser } from '@src/domain.operations/getUser';",
            "// import { User } from '@/src/domain';",
            "const fixture = \"import { User } from '@/src/domain';\";",
            '',
          ].join('\n'),
        );
      });
    });

    when('[t1] the check runs over the comment and the string alone', () => {
      then('it does not flag the file', async () => {
        const textOnly = contents.split('\n').slice(3).join('\n');
        const error = await getError(async () =>
          check(textOnly, asContext<FileCheckContext>()),
        );
        expect(error.message).toEqual('does not match bad practice');
      });
    });
  });

  given('[case4] a package subpath that names an old dir, beside the repo alias forms', () => {
    // .teeth = repoint every specifier, package or not, and [t1] reddens on the package line
    const contents = [
      "import { x } from 'some-lib/services/x';",
      "import { y } from '@scope/lib/data/y';",
      "import { daoUser } from '@/src/data/dao/daoUser';",
      "import { getUser } from 'src/logic/getUser';",
      '',
    ].join('\n');

    when('[t0] the check runs over the package lines alone', () => {
      then('it does not flag the file', async () => {
        const packagesOnly = contents.split('\n').slice(0, 2).join('\n');
        const error = await getError(async () =>
          check(packagesOnly, asContext<FileCheckContext>()),
        );
        expect(error.message).toEqual('does not match bad practice');
      });
    });

    when('[t1] the fix runs', () => {
      then('the repo specifiers are repointed, and each package specifier is left as written', async () => {
        const fixed = await fix(contents, asContext<FileFixContext>());
        expect(fixed.contents).toEqual(
          [
            "import { x } from 'some-lib/services/x';",
            "import { y } from '@scope/lib/data/y';",
            "import { daoUser } from '@/src/access/daos/daoUser';",
            "import { getUser } from 'src/domain.operations/getUser';",
            '',
          ].join('\n'),
        );
      });
    });
  });
});
