import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { given, then, when } from 'test-fns';
import yaml from 'yaml';

/**
 * .what = clamps #823: the npm publish workflow skips, green, a package that declares
 *   `"private": true`, with a note on the step summary
 * .note = the subject is the shipped TEMPLATE. this file sits at the practice ROOT, so
 *   declapract never emits it (per the #583 relocation convention).
 */

type Job = {
  needs?: string[];
  if?: string;
  steps?: { id?: string; run?: string }[];
};

const workflow = yaml.parse(
  fs.readFileSync(
    path.join(__dirname, 'best-practice/.github/workflows/.publish-npm.yml'),
    'utf-8',
  ),
) as { jobs: Record<string, Job> };

describe('cicd-package .publish-npm.yml', () => {
  given('[case1] the shipped template', () => {
    when('[t0] the publish job is read', () => {
      then('[#823] publish waits on the visibility job and skips a private package', () => {
        expect(workflow.jobs.publish?.needs).toContain('visibility');
        expect(workflow.jobs.publish?.if).toContain(
          "needs.visibility.outputs.is-private != 'true'",
        );
      });
    });

    when('[t1] the visibility step runs against a package.json', () => {
      const detectRun =
        workflow.jobs.visibility?.steps?.find((s) => s.id === 'detect')?.run ??
        '';

      const run = (input: { packageJson: Record<string, unknown> }) => {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'publish-'));
        fs.writeFileSync(
          path.join(dir, 'package.json'),
          JSON.stringify(input.packageJson),
        );
        const output = path.join(dir, 'output');
        const summary = path.join(dir, 'summary');
        fs.writeFileSync(output, '');
        fs.writeFileSync(summary, '');
        const res = spawnSync('bash', ['-e', '-c', detectRun], {
          cwd: dir,
          env: {
            ...process.env,
            GITHUB_OUTPUT: output,
            GITHUB_STEP_SUMMARY: summary,
          },
        });
        return {
          code: res.status,
          output: fs.readFileSync(output, 'utf-8'),
          summary: fs.readFileSync(summary, 'utf-8'),
        };
      };

      then('[#823] a private package is flagged, with a note that names private: true', () => {
        const res = run({ packageJson: { name: 'x', private: true } });
        expect(res.code).toEqual(0);
        expect(res.output).toContain('is-private=true');
        expect(res.summary).toContain('private: true');
        expect(res.summary).toMatchSnapshot('the step summary, a private package');
        expect(res.output).toMatchSnapshot('the step output, a private package');
      });

      then('[#823] a public package is not flagged', () => {
        const res = run({ packageJson: { name: 'x' } });
        expect(res.code).toEqual(0);
        expect(res.output).toContain('is-private=false');
        expect(res.summary).toEqual('');
        expect(res.output).toMatchSnapshot('the step output, a public package');
      });
    });
  });
});
