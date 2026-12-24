import fs from 'fs/promises';
import path from 'node:path';

import { executeApply } from 'declapract';
import { genTempDir, given, then, useThen, when } from 'test-fns';

/**
 * .what = end-to-end proof that the node practice keeps a scoped package `name` (#815), run through
 *   the REAL declapract apply pipeline against a genTempDir clone of a consumer repo whose name is
 *   `@ehmpathy/svc-example` and whose projectName is `svc-example`.
 * .why  = the declared contents are built by a `contents` function that reads the neighbor
 *   package.json; only the pipeline proves the build feeds the CONTAINS check and fix.
 * .teeth = restore the single `name` template and the name is rewritten to `svc-example`
 */
describe('node package.json scoped name (#815)', () => {
  given('[#815] a repo whose package name is scoped and whose repo slug is not', () => {
    const tempDir = genTempDir({
      slug: 'declapract-node-scoped-package-name',
      clone: './src/practices/node/.test/assets/repo-scoped-package-name',
      symlink: [{ at: 'declarations', to: 'src' }],
    });

    const readText = () => fs.readFile(path.join(tempDir, 'package.json'), 'utf-8');
    const read = async () => JSON.parse(await readText());
    const applyFix = () =>
      executeApply({
        config: path.join(tempDir, 'declapract.use.yml'),
        practice: 'node',
        file: 'package.json',
      });

    when('[t1] the fix is applied', () => {
      const result = useThen('the apply succeeds', async () => {
        const textBefore = await readText();
        await applyFix();
        return { pkg: await read(), textBefore, textAfter: await readText() };
      });

      then('the package.json before and after apply matches snapshot', () => {
        expect(result.textBefore).toMatchSnapshot('package.json — before');
        expect(result.textAfter).toMatchSnapshot('package.json — after');
      });

      then('the scoped name is kept, with no rename', () => {
        expect(result.pkg.name).toEqual('@ehmpathy/svc-example');
      });

      then('the repo urls read projectName', () => {
        expect(result.pkg.repository).toEqual('ehmpathy/svc-example');
        expect(result.pkg.homepage).toEqual(
          'https://github.com/ehmpathy/svc-example',
        );
      });
    });

    when('[t2] the fix is applied a second time', () => {
      const result = useThen('a second apply over its own output', async () => {
        const before = await read();
        await applyFix();
        return { before, after: await read() };
      });

      then('the second apply changes zero bytes', () => {
        expect(result.after).toEqual(result.before);
      });
    });
  });
});
