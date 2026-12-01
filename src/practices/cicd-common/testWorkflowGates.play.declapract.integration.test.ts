import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { given, then, when } from 'test-fns';
import yaml from 'yaml';

/**
 * .what = proves the gates of the reusable test + install workflows
 *         (#831 timeout, #833 stale shard pattern, #829 prepare:ci seam, #822 install ref)
 * .how  = parse each yaml and assert on the parsed jobs and steps; run the shard setup step's own
 *         `run` block under bash, with a fake `npx` that lists files for chosen patterns
 */

type Step = {
  id?: string;
  name?: string;
  if?: string;
  run?: string;
  uses?: string;
  with?: Record<string, unknown>;
};
type Job = { 'timeout-minutes'?: number; steps?: Step[] };

const githubDir = path.join(__dirname, 'best-practice/.github');
const readYaml = (rel: string) => fs.readFileSync(path.join(githubDir, rel), 'utf-8');

// .note = yaml.parse returns any (an external boundary); each cast names only the paths read
const dotTest = yaml.parse(readYaml('workflows/.test.yml')) as { jobs: Record<string, Job> };
const dotInstall = yaml.parse(readYaml('workflows/.install.yml')) as {
  on: {
    workflow_call: { inputs?: Record<string, { required?: boolean; default?: unknown; type?: string }> };
  };
  jobs: { pnpm: Job };
};
const shardsSetup = yaml.parse(readYaml('actions/test-shards-setup/action.yml')) as {
  runs: { steps: Step[] };
};
const setupRun = shardsSetup.runs.steps.find((step) => step.id === 'generate')?.run ?? '';

describe('reusable test + install workflows', () => {
  given('[case1] the jobs of .test.yml', () => {
    when('[t0] each test-* job is read', () => {
      const testJobs = Object.entries(dotTest.jobs).filter(([name]) => name.startsWith('test-'));

      then('[#831] there are test-* jobs to gate', () => {
        expect(testJobs.length).toBeGreaterThanOrEqual(8);
      });

      then('[#831] each test-* job declares timeout-minutes: 7', () => {
        const caps: Record<string, number | undefined> = {};
        for (const [name, job] of testJobs) caps[name] = job['timeout-minutes'];
        expect(Object.values(caps).every((cap) => cap === 7)).toEqual(true);
        expect(caps).toMatchSnapshot('[#831] timeout of each test job');
      });

      then('[#831] the cap carries a comment that names the cure', () => {
        const text = readYaml('workflows/.test.yml');
        const capLines = text.split('\n').filter((line) => line.includes('timeout-minutes: 7'));
        expect(capLines.length).toEqual(testJobs.length);
        expect(capLines.every((line) => /more shards/.test(line) && /never a higher cap/.test(line))).toEqual(
          true,
        );
      });
    });

    when('[t1] each shard job is read', () => {
      const shardJobs = ['test-shards-integration', 'test-shards-acceptance'];

      then('[#829] each shard job runs prepare:ci right after prepare:rhachet', () => {
        for (const name of shardJobs) {
          const steps = dotTest.jobs[name]?.steps ?? [];
          const at = steps.findIndex((step) => step.name === 'prepare:rhachet');
          expect(at).toBeGreaterThanOrEqual(0);
          expect(steps[at + 1]?.run).toEqual('npm run prepare:ci --if-present');
        }
      });
    });

    when('[t2] the enshard job is read', () => {
      then('[#833] it checks out the tree and node_modules, so jest can list tests', () => {
        const steps = dotTest.jobs.enshard?.steps ?? [];
        const checkout = steps.find((step) => step.uses?.startsWith('actions/checkout'));
        expect(checkout?.with?.['sparse-checkout']).toBeUndefined();
        expect(steps.some((step) => step.uses?.startsWith('actions/cache/restore'))).toEqual(true);
      });
    });
  });

  given('[case2] the .install.yml inputs', () => {
    when('[t0] the workflow_call inputs are read', () => {
      then('[#822] it declares an optional ref, default empty', () => {
        expect(dotInstall.on.workflow_call.inputs?.ref).toMatchObject({
          type: 'string',
          required: false,
          default: '',
        });
      });

      then('[#822] the checkout passes the ref', () => {
        const checkout = dotInstall.jobs.pnpm.steps?.find((step) => step.uses?.startsWith('actions/checkout'));
        expect(checkout?.with?.ref).toEqual('${{ inputs.ref }}');
      });
    });
  });

  given('[case3] the test-shards-setup step', () => {
    /**
     * .what = run the setup step in a temp repo whose fake `npx jest --listTests <pattern>` lists a
     *         file only for patterns in `matched`
     */
    const runSetup = (input: { explicit: string[][]; matched: string[] }) => {
      const repoDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shards-setup-'));
      const binDir = path.join(repoDir, 'bin');
      fs.mkdirSync(binDir);
      const fakeNpx = [
        '#!/usr/bin/env bash',
        'echo "$@" >> "$FAKE_NPX_LOG"',
        'case "|$FAKE_MATCHED|" in',
        '  *"|$5|"*) echo "/repo/$5.test.ts" ;;',
        'esac',
      ].join('\n');
      fs.writeFileSync(path.join(binDir, 'npx'), fakeNpx, { mode: 0o755 });
      const explicit = input.explicit.map((patterns) => ({ patterns }));
      fs.writeFileSync(
        path.join(repoDir, 'jest.integration.shards.jsonc'),
        `{\n  // a comment\n  "explicit": ${JSON.stringify(explicit)},\n  "dynamic": { "shards": 2 }\n}\n`,
      );
      const outputPath = path.join(repoDir, 'github-output');
      const logPath = path.join(repoDir, 'npx-log');
      const run = setupRun
        .replace('${{ inputs.config-file }}', 'jest.integration.shards.jsonc')
        .replace('${{ inputs.test-type }}', 'integration');
      const res = spawnSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', run], {
        cwd: repoDir,
        env: {
          ...process.env,
          // .why = a host BASH_ENV may define an `npx` function that shadows the fake on PATH
          BASH_ENV: '',
          PATH: `${binDir}:${process.env.PATH}`,
          GITHUB_OUTPUT: outputPath,
          FAKE_NPX_LOG: logPath,
          FAKE_MATCHED: input.matched.join('|'),
        },
      });
      return {
        code: res.status,
        stdout: res.stdout.toString(),
        stderr: res.stderr.toString(),
        output: fs.existsSync(outputPath) ? fs.readFileSync(outputPath, 'utf-8') : '',
        npxLog: fs.existsSync(logPath) ? fs.readFileSync(logPath, 'utf-8') : '',
      };
    };

    when('[t0] every explicit pattern matches a test', () => {
      const res = runSetup({ explicit: [['src/a'], ['src/b', 'src/c']], matched: ['src/a', 'src/b', 'src/c'] });

      then('[#833] the job passes and emits the matrix', () => {
        expect({ code: res.code, stderr: res.stderr }).toEqual({ code: 0, stderr: '' });
        expect(res.output).toContain('"type":"explicit"');
      });

      then('[#833] each pattern is listed via the suite config', () => {
        expect(res.npxLog.trim().split('\n')).toEqual([
          'jest -c jest.integration.config.ts --listTests src/a',
          'jest -c jest.integration.config.ts --listTests src/b',
          'jest -c jest.integration.config.ts --listTests src/c',
        ]);
      });
    });

    when('[t1] one explicit pattern matches no test', () => {
      const res = runSetup({ explicit: [['src/a'], ['src/stale']], matched: ['src/a'] });

      then('[#833] the job fails', () => {
        expect(res.code).not.toEqual(0);
      });

      then('[#833] it prints a github ::error:: that names the pattern and the config', () => {
        expect(res.stdout).toContain('::error::');
        expect(res.stdout).toContain('ConstraintError: shard pattern matches no test');
        expect(res.stdout).toContain('src/stale');
        expect(res.stdout).toContain('jest.integration.config.ts');
        expect(res.stdout).not.toContain('pattern: src/a,');
      });

      then('[#833] the matrix is never emitted', () => {
        expect(res.output).toEqual('');
      });
    });
  });
});
