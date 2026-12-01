import fs from 'fs/promises';
import path from 'node:path';

import { executeApply } from 'declapract';
import { given, then, useBeforeAll, when } from 'test-fns';

import { genTempRepoWithDeclarationsOutside } from '../../../../utils/genTempRepoWithDeclarationsOutside';

jest.setTimeout(300_000);

const PATH_OF_PACKAGE_JSON = 'package.json';
const PATH_OF_APIKEYS_SH = '.agent/repo=.this/role=any/skills/use.apikeys.sh';

/**
 * .what = [#824] end-to-end proof that an upgrade leaves neither `use.apikeys.sh` nor the
 *   `test:auth` entry that sources it
 * .why  = a CONTAINS best-practice check never drops an undeclared key, so `test:auth` once
 *   survived the delete of its own file. only the real pipeline proves both bad-practices fire.
 */
describe('cicd-common/old-use-apikeys', () => {
  given('[case1] a repo with test:auth and use.apikeys.sh', () => {
    const tempDir = genTempRepoWithDeclarationsOutside({
      slug: 'cicd-common-old-use-apikeys',
      clone:
        './src/practices/cicd-common/bad-practices/old-use-apikeys/.test/assets/repo-with-test-auth',
      declarations: './src/.test/assets/cicd-common/declarations',
      symlink: [{ at: 'node_modules', to: 'node_modules' }],
    });
    const read = (relativePath: string) =>
      fs.readFile(path.join(tempDir, relativePath), 'utf-8');
    const exists = (relativePath: string) =>
      fs
        .access(path.join(tempDir, relativePath))
        .then(() => true)
        .catch(() => false);

    when('[t0] before any apply', () => {
      then('the package.json matches snapshot', async () => {
        expect(await read(PATH_OF_PACKAGE_JSON)).toMatchSnapshot(
          'package.json -- before',
        );
      });

      then('both the test:auth entry and the file are present', async () => {
        expect(await read(PATH_OF_PACKAGE_JSON)).toContain('test:auth');
        expect(await exists(PATH_OF_APIKEYS_SH)).toEqual(true);
      });
    });

    when('[t1] the practice is applied', () => {
      useBeforeAll(async () => {
        for (const file of [PATH_OF_PACKAGE_JSON, PATH_OF_APIKEYS_SH])
          await executeApply({
            config: path.join(tempDir, 'declapract.use.yml'),
            practice: 'cicd-common',
            file,
          });
      }, 240_000);

      then('[#824] neither test:auth nor use.apikeys.sh remains', async () => {
        const contents = await read(PATH_OF_PACKAGE_JSON);
        expect(contents).not.toContain('test:auth');
        expect(contents).not.toContain('use.apikeys.sh');
        expect(await exists(PATH_OF_APIKEYS_SH)).toEqual(false);
      });

      then('the other entries are kept', async () => {
        const pkg = JSON.parse(await read(PATH_OF_PACKAGE_JSON));
        expect(pkg.scripts.test).toEqual('npm run test:unit');
        expect(pkg.scripts['test:unit']).toEqual('jest');
      });

      then('the package.json after matches snapshot', async () => {
        expect(await read(PATH_OF_PACKAGE_JSON)).toMatchSnapshot(
          'package.json -- after',
        );
      });
    });
  });
});
