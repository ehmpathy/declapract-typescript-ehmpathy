import fs from 'fs';
import path from 'path';
import { given, then, when } from 'test-fns';

/**
 * .what = clamps the build exclude that keeps `src/utils/useKeyrack.ts` out of `dist/`
 * .why  = the util imports `rhachet/keyrack`, a devDependency; a package that published
 *         `dist/utils/useKeyrack.js` would fail on `require` for each consumer without rhachet.
 *         the old path under `src/.test/` was excluded by `**` + `/.test/**`; at `src/utils/`
 *         the exclude is one line, and a template with no such line ships the util to `dist/`
 */
const TSCONFIG_BUILD = path.join(
  __dirname,
  'best-practice',
  'tsconfig.build.json',
);

describe('tsconfig.build.json keeps useKeyrack out of dist', () => {
  given('[case1] the shipped build config', () => {
    const contents = fs.readFileSync(TSCONFIG_BUILD, 'utf-8');
    const excludeLines = contents
      .split('\n')
      .filter((line) => line.includes('"src/utils/useKeyrack.ts"'));

    when('[t0] its exclude list is read', () => {
      then('src/utils/useKeyrack.ts is excluded exactly once', () => {
        expect(excludeLines.length).toEqual(1);
      });

      then('the exclude sits inside the exclude list, after the include list', () => {
        expect(contents.indexOf('"exclude"')).toBeGreaterThan(
          contents.indexOf('"include"'),
        );
        expect(contents.indexOf('"src/utils/useKeyrack.ts"')).toBeGreaterThan(
          contents.indexOf('"exclude"'),
        );
      });

      then('the exclude line says why', () => {
        expect(excludeLines[0]).toContain('devDependency');
      });

      then('the shipped build config matches snapshot', () => {
        expect(contents).toMatchSnapshot();
      });
    });
  });
});
