import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

import type { Config } from 'jest';
import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

import { getModuleExportsFromTsSource } from '../../utils/getModuleExportsFromTsSource';

/**
 * .what = clamps #829 item 1: the integration config merges an optional repo-local
 *         `jest.integration.excludes.ts` (an array of testPathIgnorePatterns), so a repo's excludes
 *         survive an upgrade; and the seam is a no-op when the file is absent
 * .why  = the template is rewritten on upgrade, so a repo-local exclusion (a live-api `*.real` suite
 *         that ci has no credential for) was dropped, and the dropped suite ran on ci and went red
 * .teeth = drop the merge from a config and the present case lists the excluded suite; make the seam
 *          require the file and the absent case throws
 * .why integration = runs the shipped config through a real `jest --listTests` over a fixture tree
 */
const TWINS = [
  { name: 'tests-node', practice: 'tests-node' },
  { name: 'tests-expo', practice: 'tests-expo' },
];

const EXCLUDES_SOURCE = "export default ['\\\\.real\\\\.integration\\\\.test\\\\.ts$'];\n";

/**
 * .what = list the suites jest would run under the shipped integration config, at a fixture root
 * .note = the config's `__dirname` and `process` are stood in; its two builtin requires are real, and
 *         the excludes file is read through the same source evaluator, so the seam runs as written
 */
const listSuites = (input: { practice: string; withExcludes: boolean }) => {
  const rootDir = join(
    realpathSync(genTempDir({ slug: `jest-excludes-${input.practice}-${input.withExcludes}` })),
    'clone',
  );
  for (const file of ['src/a.integration.test.ts', 'src/b.real.integration.test.ts']) {
    mkdirSync(dirname(join(rootDir, file)), { recursive: true });
    writeFileSync(join(rootDir, file), "test('x', () => undefined);\n");
  }
  if (input.withExcludes) writeFileSync(join(rootDir, 'jest.integration.excludes.ts'), EXCLUDES_SOURCE);

  const source = readFileSync(
    join(__dirname, '..', input.practice, 'best-practice', 'jest.integration.config.ts'),
    'utf-8',
  );
  const { default: config } = getModuleExportsFromTsSource<{ default: Config }>({
    source: `const __dirname = ${JSON.stringify(rootDir)};\nconst process = { env: {} };\n${source}`,
    requireStub: (id) => {
      if (id === 'node:fs') return { existsSync };
      if (id === 'node:path') return { join };
      if (id.endsWith('jest.integration.excludes.ts'))
        return getModuleExportsFromTsSource({
          source: readFileSync(id, 'utf-8'),
          requireStub: () => {
            throw new Error('the excludes file has no requires');
          },
        });
      throw new Error(`no stub for require('${id}')`);
    },
  });
  const configJson = JSON.stringify({
    rootDir,
    testMatch: config?.testMatch,
    testPathIgnorePatterns: config?.testPathIgnorePatterns,
    modulePathIgnorePatterns: config?.modulePathIgnorePatterns,
  });
  const result = spawnSync(
    join(__dirname, '../../../node_modules/.bin/jest'),
    ['--listTests', '--no-watchman', '--config', configJson],
    { cwd: rootDir },
  );
  const listed = result.stdout
    .toString()
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => relative(rootDir, line))
    .sort();
  return { stderr: result.stderr.toString(), listed };
};

describe('jest.integration.excludes.ts seam', () => {
  for (const twin of TWINS) {
    given(`[case] the ${twin.name} integration config`, () => {
      when('[t0] the repo has a jest.integration.excludes.ts', () => {
        const scene = useBeforeAll(async () => listSuites({ practice: twin.practice, withExcludes: true }));

        then('[#829] the repo excludes are merged: the excluded suite is not listed', () => {
          expect(scene.stderr).toEqual('');
          expect(scene.listed).toEqual(['src/a.integration.test.ts']);
        });
      });

      when('[t1] the repo has no jest.integration.excludes.ts', () => {
        const scene = useBeforeAll(async () => listSuites({ practice: twin.practice, withExcludes: false }));

        then('[#829] the seam is a no-op: every integration suite is listed', () => {
          expect(scene.stderr).toEqual('');
          expect(scene.listed).toEqual(['src/a.integration.test.ts', 'src/b.real.integration.test.ts']);
        });
      });
    });
  }
});
