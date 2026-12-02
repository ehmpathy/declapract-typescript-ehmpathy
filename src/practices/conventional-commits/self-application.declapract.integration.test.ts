import fs from 'node:fs';
import path from 'node:path';

import { given, then, when } from 'test-fns';

import { getOneTestCommitsCommand } from './.test/getOneTestCommitsCommand';

/**
 * .what = this repo's own commitlint.config.js equals the one the conventional-commits practice declares
 * .why  = ci lints this repo's commits with its root copy. the root once lacked the footer allowance the
 *         template shipped (#516), so the #843 squash red every pr after it (#860, #861). the clamp makes
 *         that drift a red test before it reaches main
 * .teeth = delete a rule from either copy and this reddens, with the diff in the failure
 * .note = this file sits at the practice ROOT, so declapract never emits it
 */

const repoRoot = path.join(__dirname, '../../..');
const templateDir = path.join(__dirname, 'best-practice');

/**
 * .what = reads one file as utf-8 text
 * .why = the clamp compares two files byte for byte, so both read the same way
 */
const getOneFileText = (input: { path: string }): string => fs.readFileSync(input.path, 'utf-8');

describe('conventional-commits self-application', () => {
  given('[case1] this repo consumes its own conventional-commits practice', () => {
    when('[t0] its root commitlint.config.js is compared to the template', () => {
      then(
        'it equals the template; on drift, sync it via: rhx declapract.self.apply --practice conventional-commits --file commitlint.config.js',
        () => {
          expect(getOneFileText({ path: path.join(repoRoot, 'commitlint.config.js') })).toEqual(
            getOneFileText({ path: path.join(templateDir, 'commitlint.config.js') }),
          );
        },
      );
    });

    when('[t1] its root commitlint.config.js is read', () => {
      then('it grades the footer at warn 140, and its full text is snapped for review', () => {
        const root = getOneFileText({ path: path.join(repoRoot, 'commitlint.config.js') });
        expect(root).toContain("'footer-max-line-length': [1, 'always', 140],");
        expect(root).toMatchSnapshot('commitlint.config.js — root');
      });
    });

    /**
     * .what = this repo's own `test:commits` equals the one the template declares
     * .why = ci grades this repo's commits with the root command. before #878 the two had drifted
     *        (`npx commitlint --from $LAST_TAG` beside `commitlint --from "${LAST_TAG:-}"`) and no test saw it;
     *        a range fix that lands in one copy and not the other would pass review and fail in ci
     */
    when('[t2] its root package.json test:commits is compared to the template', () => {
      then(
        'it equals the template; on drift, sync it via: rhx declapract.self.apply --practice conventional-commits --file package.json',
        () => {
          expect(getOneTestCommitsCommand({ packageJson: path.join(repoRoot, 'package.json') })).toEqual(
            getOneTestCommitsCommand({ packageJson: path.join(templateDir, 'package.json') }),
          );
        },
      );
    });
  });
});
