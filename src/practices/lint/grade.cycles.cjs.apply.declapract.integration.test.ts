import fs from 'fs/promises';
import path from 'node:path';

import { executeApply } from 'declapract';
import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

// executeApply is slow (full practice evaluation), so widen the jest budget
jest.setTimeout(180_000);

/**
 * .what = the upgrade journey: an adopter on the prior `test:lint:cycles` runs `declapract apply`
 * .why  = the grader is a second shipped file in a dot dir (`.dpdm/`). only executeApply proves
 *         that apply writes it byte-equal to the template, rewrites the command, leaves the
 *         adopter's `.dpdmrc.yaml` untouched, and that a second apply changes zero bytes
 * .teeth = rename `best-practice/.dpdm/` and [t0] goes red: the grader is never written
 */
const templateDir = path.join(__dirname, 'best-practice');

/**
 * .what = the `test:lint:cycles` an adopter carried before the grader shipped
 * .why  = the seed for the upgrade; dpdm itself set the exit code on any cycle, deps included
 */
const COMMAND_PRIOR =
  "EXCL=$(node -p \"(require('yaml').parse(require('fs').readFileSync('.dpdmrc.yaml','utf8'))?.exclude ?? []).join('|')\") && dpdm --no-warning --no-tree --transform --exit-code circular:1 --exclude \"$EXCL\" 'src/**/!(*.test).ts'";

/**
 * .what = read the three files the upgrade touches, as they sit in the temp repo
 */
const getAllFilesTouched = async (input: { tempDir: string }) => {
  const readOrNull = async (relative: string) =>
    fs.readFile(path.join(input.tempDir, relative), 'utf-8').catch((error) => {
      if (error?.code === 'ENOENT') return null;
      throw error;
    });
  return {
    grader: await readOrNull('.dpdm/grade.cycles.cjs'),
    packageJson: await readOrNull('package.json'),
    dpdmrc: await readOrNull('.dpdmrc.yaml'),
  };
};

describe('lint practice .dpdm/grade.cycles.cjs, via apply', () => {
  given('[case1] an adopter on the prior test:lint:cycles, with a cited exclude entry', () => {
    const tempDir = genTempDir({
      slug: 'lint-grader-upgrade',
      clone: './src/practices/lint/.test/assets/repo-dpdmrc-extant',
      symlink: [{ at: 'declarations', to: './src/.test/assets/lint/declarations' }],
    });
    const scene = useBeforeAll(async () => {
      // seed the prior command
      await fs.writeFile(
        path.join(tempDir, 'package.json'),
        `${JSON.stringify(
          {
            name: 'test-project',
            version: '1.0.0',
            scripts: { 'test:lint:cycles': COMMAND_PRIOR },
          },
          null,
          2,
        )}\n`,
      );
      const before = await getAllFilesTouched({ tempDir });

      // apply the two files the upgrade owes, twice
      const config = path.join(tempDir, 'declapract.use.yml');
      await executeApply({ config, file: '.dpdm/grade.cycles.cjs' });
      await executeApply({ config, file: 'package.json' });
      const after1 = await getAllFilesTouched({ tempDir });
      await executeApply({ config, file: '.dpdm/grade.cycles.cjs' });
      await executeApply({ config, file: 'package.json' });
      const after2 = await getAllFilesTouched({ tempDir });

      // read the template the adopter should receive
      const graderTemplate = await fs.readFile(
        path.join(templateDir, '.dpdm/grade.cycles.cjs'),
        'utf-8',
      );
      const commandTemplate: string = JSON.parse(
        await fs.readFile(path.join(templateDir, 'package.json'), 'utf-8'),
      ).scripts['test:lint:cycles'];
      return { before, after1, after2, graderTemplate, commandTemplate };
    }, 170_000);

    when('[t0] declapract apply', () => {
      then('the grader was absent before', () => {
        expect(scene.before.grader).toEqual(null);
      });

      then('the grader is written byte-equal to the template', () => {
        expect(scene.after1.grader).toEqual(scene.graderTemplate);
      });

      then('test:lint:cycles is rewritten to the shipped command', () => {
        const scripts = JSON.parse(scene.after1.packageJson ?? '{}').scripts;
        expect(scripts['test:lint:cycles']).toEqual(scene.commandTemplate);
      });

      then('the adopter .dpdmrc.yaml is untouched', () => {
        expect(scene.after1.dpdmrc).toEqual(scene.before.dpdmrc);
      });
    });

    when('[t1] declapract apply a second time', () => {
      then('zero bytes change', () => {
        expect(scene.after2).toEqual(scene.after1);
      });
    });
  });

  given('[case2] a fresh repo with no lint scripts and no grader', () => {
    const tempDir = genTempDir({
      slug: 'lint-grader-fresh',
      clone: './src/practices/lint/.test/assets/repo-dpdmrc-extant',
      symlink: [{ at: 'declarations', to: './src/.test/assets/lint/declarations' }],
    });
    const scene = useBeforeAll(async () => {
      const config = path.join(tempDir, 'declapract.use.yml');
      await executeApply({ config, file: '.dpdm/grade.cycles.cjs' });
      await executeApply({ config, file: 'package.json' });
      const after1 = await getAllFilesTouched({ tempDir });
      await executeApply({ config, file: '.dpdm/grade.cycles.cjs' });
      await executeApply({ config, file: 'package.json' });
      const after2 = await getAllFilesTouched({ tempDir });
      const graderTemplate = await fs.readFile(
        path.join(templateDir, '.dpdm/grade.cycles.cjs'),
        'utf-8',
      );
      const commandTemplate: string = JSON.parse(
        await fs.readFile(path.join(templateDir, 'package.json'), 'utf-8'),
      ).scripts['test:lint:cycles'];
      return { after1, after2, graderTemplate, commandTemplate };
    }, 170_000);

    when('[t0] declapract apply', () => {
      then('the grader is written byte-equal to the template', () => {
        expect(scene.after1.grader).toEqual(scene.graderTemplate);
      });

      then('test:lint:cycles is set to the shipped command', () => {
        const scripts = JSON.parse(scene.after1.packageJson ?? '{}').scripts;
        expect(scripts['test:lint:cycles']).toEqual(scene.commandTemplate);
      });
    });

    when('[t1] declapract apply a second time', () => {
      then('zero bytes change', () => {
        expect(scene.after2).toEqual(scene.after1);
      });
    });
  });
});
