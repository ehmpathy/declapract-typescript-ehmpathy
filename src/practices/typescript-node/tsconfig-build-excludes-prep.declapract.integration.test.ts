import fs from 'fs';
import path from 'path';
import { given, then, when } from 'test-fns';

/**
 * .what = clamps the `.prep.ts` convention: the build config excludes every `*.prep.ts`, the way
 *         it excludes `*.test.ts`
 * .why  = a prep-time file (jest setup, schema provision, `useKeyrack`) imports devDependencies such
 *         as `rhachet/keyrack`; a package that published it to `dist/` would fail on `require` for
 *         each consumer without them. one suffix rule keeps the whole class out, with no per-file line
 * .teeth = drop the `**\/*.prep.ts` line from the template and [t0] reddens
 */
const TSCONFIG_BUILD = path.join(__dirname, 'best-practice', 'tsconfig.build.json');

describe('tsconfig.build.json excludes the .prep.ts convention', () => {
  given('[case1] the shipped build config', () => {
    const contents = fs.readFileSync(TSCONFIG_BUILD, 'utf-8');
    const lines = contents.split('\n');

    when('[t0] its exclude list is read', () => {
      then('every *.prep.ts is excluded exactly once', () => {
        expect(lines.filter((line) => line.includes('"**/*.prep.ts"')).length).toEqual(1);
      });

      then('the exclude sits inside the exclude list, beside the test exclude', () => {
        const at = contents.indexOf('"**/*.prep.ts"');
        expect(at).toBeGreaterThan(contents.indexOf('"exclude"'));
        expect(contents.indexOf('"**/*.test.ts"')).toBeGreaterThan(contents.indexOf('"exclude"'));
      });

      then('no exclude names one prep file, so the suffix is the whole rule', () => {
        expect(contents).not.toContain('useKeyrack');
      });
    });
  });
});
