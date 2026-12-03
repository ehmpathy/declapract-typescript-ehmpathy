import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

/**
 * .what = proves under real jest that the shipped tests-node integration config and prepare load
 *         both repo seams: `jest.integration.excludes.ts` (#829 #849) and
 *         `jest.integration.prepare.repo.ts` (#821), each a `.ts` file read by a runtime `require`
 * .why  = the seam tests evaluate the template source with a stubbed `require`, so they cannot see
 *         whether jest's transform still hooks `require` when the config loads and when the setup
 *         function runs. a seam that only loads under the stub would ship and fail at startup
 * .teeth = point the prepare at a seam jest cannot load and [t0] reddens at startup; drop the
 *          excludes spread and [t0] runs the excluded suite
 * .note = the config and prepare are the templates as shipped; only their two leaf modules
 *         (`useKeyrack`, `useWakeOfLivedb`) and the env file stand in as no-ops, since they reach
 *         keyrack and aws. node_modules links to this repo's, so jest, @swc/jest, and
 *         esbuild-register are the versions the template declares
 */
jest.setTimeout(3 * 60 * 1000);

const TEMPLATE_DIR = join(__dirname, '..', 'tests-node', 'best-practice');
const REPO_ROOT = join(__dirname, '..', '..', '..');

/**
 * .what = a temp repo with the shipped config and prepare, both seams, and two suites: one the
 *         excludes seam skips, and one that asserts the repo prepare ran
 */
const genRepoWithSeams = (): string => {
  const rootDir = realpathSync(genTempDir({ slug: 'jest-seams-under-jest' }));
  // autoprune roots its temp dirs at the git root, so the repo is a git repo
  const init = spawnSync('git', ['init', '-q'], { cwd: rootDir });
  if (init.status !== 0)
    throw new Error(`git init failed: ${init.stderr.toString()}`);
  symlinkSync(join(REPO_ROOT, 'node_modules'), join(rootDir, 'node_modules'));
  for (const file of ['jest.integration.config.ts', 'jest.integration.prepare.ts'])
    writeFileSync(join(rootDir, file), readFileSync(join(TEMPLATE_DIR, file), 'utf-8'));

  // the two leaves the prepare composes, as no-ops
  mkdirSync(join(rootDir, 'src', '.test'), { recursive: true });
  writeFileSync(
    join(rootDir, 'src', '.test', 'useKeyrack.ts'),
    'export const useKeyrack = (_input: { env: string }): void => undefined;\n',
  );
  writeFileSync(
    join(rootDir, 'src', '.test', 'useWakeOfLivedb.ts'),
    'export const useWakeOfLivedb = async (_input: { env: string; reaches: string }): Promise<void> => undefined;\n',
  );
  writeFileSync(join(rootDir, 'jest.integration.env.ts'), 'export {};\n');

  // the two seams, as a repo writes them
  writeFileSync(
    join(rootDir, 'jest.integration.prepare.repo.ts'),
    [
      "import { writeFileSync } from 'node:fs';",
      "import { join } from 'node:path';",
      '',
      'export default async (): Promise<void> => {',
      "  writeFileSync(join(__dirname, '.prepare-repo-ran'), 'yes');",
      '};',
      '',
    ].join('\n'),
  );
  writeFileSync(
    join(rootDir, 'jest.integration.excludes.ts'),
    "export default ['/src/contract/.*\\\\.live\\\\.'];\n",
  );

  // one suite that reads the marker, one the excludes seam must keep out
  mkdirSync(join(rootDir, 'src', 'contract'), { recursive: true });
  writeFileSync(
    join(rootDir, 'src', 'prepare.integration.test.ts'),
    [
      "import { existsSync } from 'node:fs';",
      "import { join } from 'node:path';",
      '',
      "test('the repo prepare ran before this suite', () => {",
      "  expect(existsSync(join(__dirname, '..', '.prepare-repo-ran'))).toEqual(true);",
      '});',
      '',
    ].join('\n'),
  );
  writeFileSync(
    join(rootDir, 'src', 'contract', 'api.live.integration.test.ts'),
    "test('excluded: must never run', () => { throw new Error('the excludes seam did not apply'); });\n",
  );
  return rootDir;
};

describe('jest integration seams, under real jest', () => {
  given('[case1] a repo with the shipped tests-node config + prepare and both seam files', () => {
    when('[t0] jest runs the integration config', () => {
      const scene = useBeforeAll(async () => {
        const rootDir = genRepoWithSeams();
        const result = spawnSync(
          join(REPO_ROOT, 'node_modules', '.bin', 'jest'),
          ['-c', 'jest.integration.config.ts', '--no-watchman', '--ci'],
          { cwd: rootDir, env: { ...process.env, CI: 'true' } },
        );
        return {
          rootDir,
          code: result.status,
          output: `${result.stdout.toString()}\n${result.stderr.toString()}`,
        };
      });

      then('[#821][#829] jest starts and the run passes', () => {
        expect({ code: scene.code, tail: scene.output.slice(-2000) }).toMatchObject({ code: 0 });
      });

      then('[#821] the repo prepare seam ran: its marker exists', () => {
        expect(existsSync(join(scene.rootDir, '.prepare-repo-ran'))).toEqual(true);
      });

      then('[#829][#849] the excludes seam applied: the live suite never ran', () => {
        expect(scene.output).toContain('prepare.integration.test.ts');
        expect(scene.output).not.toContain('api.live.integration.test.ts');
        expect(scene.output).not.toContain('the excludes seam did not apply');
      });
    });
  });
});
