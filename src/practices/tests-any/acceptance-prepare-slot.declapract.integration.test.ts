import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { genTempDir, given, then, when } from 'test-fns';

/**
 * .what = proves the `test:acceptance` command the tests-any practice ships runs a repo-owned
 *         `test:acceptance:prepare` slot after the build and before jest (#849), and is a no-op
 *         when the repo declares no such slot
 * .why  = the command is pinned whole, so a repo pre-step (e.g. a chromium fetch) was dropped on
 *         each upgrade, with no error. the practice now owns the NAME of the slot; the repo owns
 *         the body.
 * .why integration = drives a real `bash` and a real `npm run` against a temp repo -- a process
 *         boundary. jest is a stand-in function, so the order of the steps is the subject.
 */
const COMMAND = JSON.parse(
  readFileSync(join(__dirname, 'best-practice/package.json'), 'utf-8'),
)['scripts']['test:acceptance'] as string;

const MARKERS = ['BUILD', 'PREPARE', 'JEST'];

/**
 * .what = run the shipped command in a repo whose package.json declares the given commands
 * .note = jest is a function that prints a marker; build and prepare are real npm commands
 */
const runCommand = (input: { commands: Record<string, string> }) => {
  const cwd = genTempDir({ slug: 'acceptance-prepare-slot' });
  writeFileSync(
    join(cwd, 'package.json'),
    JSON.stringify({ name: 'fixture', version: '0.0.0', scripts: input.commands }),
  );
  const result = spawnSync('bash', ['-c', `jest() { echo JEST; }; ${COMMAND}`], {
    cwd,
    timeout: 60_000,
    // drop the npm context of the run that spawned this one, else `npm run` reads this repo's package.json
    env: Object.fromEntries(
      Object.entries(process.env).filter(
        ([key]) => !key.toLowerCase().startsWith('npm_') && key !== 'INIT_CWD',
      ),
    ),
  });
  const steps = result.stdout
    .toString()
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => MARKERS.includes(line));
  return { status: result.status, steps, stderr: result.stderr.toString() };
};

describe('test:acceptance prepare slot', () => {
  given('[case1] a repo that declares test:acceptance:prepare', () => {
    when('[t0] test:acceptance runs', () => {
      const result = runCommand({
        commands: {
          build: 'echo BUILD',
          'test:acceptance:prepare': 'echo PREPARE',
        },
      });

      then('[#849] the repo pre-step runs after the build and before jest', () => {
        expect({ status: result.status, stderr: result.stderr }).toEqual({ status: 0, stderr: '' });
        expect(result.steps).toEqual(['BUILD', 'PREPARE', 'JEST']);
      });
    });
  });

  given('[case2] a repo that declares no test:acceptance:prepare', () => {
    when('[t0] test:acceptance runs', () => {
      const result = runCommand({ commands: { build: 'echo BUILD' } });

      then('[#849] the slot is a no-op: build then jest, exit 0', () => {
        expect({ status: result.status, stderr: result.stderr }).toEqual({ status: 0, stderr: '' });
        expect(result.steps).toEqual(['BUILD', 'JEST']);
      });
    });
  });
});
