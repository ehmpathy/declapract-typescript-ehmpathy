import fs from 'node:fs/promises';
import path from 'node:path';

import { executeApply } from 'declapract';
import { given, then, useBeforeAll, when } from 'test-fns';

import { genTempRepoWithDeclarationsOutside } from '../../utils/genTempRepoWithDeclarationsOutside';
import { getOneTestCommitsCommand } from './.test/getOneTestCommitsCommand';

// executeApply evaluates the whole practice, so widen the jest budget
jest.setTimeout(180_000);

/**
 * .what = vision case=6 of #878: an adopter whose `test:commits` grades from the last tag takes the
 *         pull-range command on apply, with no hand-edit
 * .why = the range fix reaches a provisioned repo only through declapract's `CONTAINS` check on
 *        `package.json`; only an executed apply proves the old value fails that check and is swapped,
 *        the adopter's other commands are kept, and a second apply is a no-op
 * .note = vision case=6 [t2], a repo whose base is not main, is clamped by
 *         `commitlint-squash-body.declapract.integration.test.ts` [case4] [t5]: the named error and its repoint hint
 */
describe('conventional-commits — an adopter upgrade to the pull range (#878)', () => {
  given('[case1] an adopter repo whose test:commits grades from the last tag', () => {
    const tempDir = genTempRepoWithDeclarationsOutside({
      slug: 'conventional-commits-adopter-upgrade',
      clone: './src/practices/conventional-commits/.test/assets/repo-with-last-tag-range',
      declarations: './src/.test/assets/conventional-commits/declarations',
      symlink: [{ at: 'node_modules', to: 'node_modules' }],
    });

    const scene = useBeforeAll(async () => {
      const config = path.join(tempDir, 'declapract.use.yml');
      const read = () => fs.readFile(path.join(tempDir, 'package.json'), 'utf-8');
      const before = await read();
      await executeApply({ config, practice: 'conventional-commits', file: 'package.json' });
      const after1 = await read();
      await executeApply({ config, practice: 'conventional-commits', file: 'package.json' });
      const after2 = await read();
      return { before, after1, after2, template: getOneTestCommitsCommand({ packageJson: path.join(__dirname, 'best-practice/package.json') }) };
    }, 170_000);

    when('[t0] before any apply', () => {
      then('test:commits grades from the last tag', () => {
        expect(JSON.parse(scene.before).scripts['test:commits']).toContain('git describe --tags');
      });
    });

    when('[t1] the conventional-commits practice is applied', () => {
      then('test:commits equals the template: from the merge base with origin/main', () => {
        const value = JSON.parse(scene.after1).scripts['test:commits'];
        expect(value).toEqual(scene.template);
        expect(value).toContain('git merge-base origin/main HEAD');
        expect(value).not.toContain('git describe --tags');
      });

      then("the adopter's other commands are kept", () => {
        expect(JSON.parse(scene.after1).scripts['test:types']).toEqual('tsc --noEmit');
      });

      then('the before + after contents match snapshot', () => {
        expect(scene.after1).not.toEqual(scene.before);
        expect(scene.before).toMatchSnapshot('package.json — before');
        expect(scene.after1).toMatchSnapshot('package.json — after');
      });
    });

    when('[t2] the practice is applied a second time', () => {
      then('the second apply is a no-op', () => {
        expect(scene.after2).toEqual(scene.after1);
      });
    });
  });
});
