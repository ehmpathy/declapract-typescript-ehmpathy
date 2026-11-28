import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { MalfunctionError } from 'helpful-errors';
import { given, then, useBeforeAll, when } from 'test-fns';

/**
 * .what = pins the grader adopters receive: the compiled `dist/` copy, and the packed tarball
 * .why  = the grader ships in a dot dir (`.dpdm/`); a compile or pack that drops it leaves every
 *         adopter's apply without the file, and every gate in the absent-grader guard
 * .note = the acceptance lane runs `npm run build` first, so `dist/` is fresh here. it sits at the
 *         src root, not beside the lint practice: compile copies each practice dir into the dist
 *         test assets, so a test in a practice dir would also run from each copy
 * .teeth = exclude `.dpdm` from the package `files`, or have compile skip dot dirs, and it goes red
 */
const repoRoot = path.join(__dirname, '..');
const RELATIVE = 'practices/lint/best-practice/.dpdm/grade.cycles.cjs';

describe('lint grade.cycles.cjs, as shipped to adopters', () => {
  given('[case1] the built package', () => {
    when('[t0] compile has written dist/', () => {
      then('dist has the grader byte-equal to its template', () => {
        const distPath = path.join(repoRoot, 'dist', RELATIVE);
        expect(existsSync(distPath)).toEqual(true);
        expect(readFileSync(distPath, 'utf8')).toEqual(
          readFileSync(path.join(repoRoot, 'src', RELATIVE), 'utf8'),
        );
      });
    });

    when('[t1] npm packs the package', () => {
      const packed = useBeforeAll(async () => {
        // .note = the npm pack preview flag lists the tarball files and writes no tarball. npm pack
        //         runs `prepare` despite --ignore-scripts; CI=true is the repo's own skip for it
        const run = spawnSync(
          'npm',
          ['pack', '--dry-run', '--json', '--ignore-scripts'],
          { cwd: repoRoot, timeout: 120_000, env: { ...process.env, CI: 'true' } },
        );
        if (run.status !== 0)
          throw new MalfunctionError('npm pack preview failed', {
            status: run.status,
            stderr: String(run.stderr),
          });
        const files: { path: string }[] =
          JSON.parse(String(run.stdout))[0]?.files ?? [];
        return { paths: Array.from(files, (file) => file.path) };
      });

      then('the tarball carries the grader under dist/', () => {
        expect(packed.paths).toContain(`dist/${RELATIVE}`);
      });
    });
  });
});
