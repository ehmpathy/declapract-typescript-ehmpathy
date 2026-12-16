import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { given, then, when } from 'test-fns';
import yaml from 'yaml';

/**
 * .what = clamps on the workflow templates every practice ships
 * .note = the subject is the shipped TEMPLATE, read from disk. this file sits at the practice
 *         ROOT, so declapract never emits it (per the #583 relocation convention).
 */

type Step = {
  name?: string;
  uses?: string;
  run?: string;
  with?: Record<string, string>;
};
type Workflow = { jobs: Record<string, { steps?: Step[] }> };

const practicesDir = path.join(__dirname, '..');

// every workflow template of every practice
const templates = fs
  .readdirSync(practicesDir, { recursive: true })
  .flatMap((file) => (typeof file === 'string' ? [file] : []))
  .filter((file) => /best-practice\/\.github\/workflows\/[^/]+\.yml$/.test(file))
  .flatMap((file) => [
    { file, contents: fs.readFileSync(path.join(practicesDir, file), 'utf-8') },
  ]);

describe('workflow templates', () => {
  given('[case1] every workflow template of every practice', () => {
    when('[t0] the npm version is read', () => {
      then('[#834] the templates carry some workflows', () => {
        expect(templates.length).toBeGreaterThan(5);
      });

      then('[#834] no template names npm@latest', () => {
        const offenders = templates
          .filter((t) => /npm@latest/.test(t.contents))
          .flatMap((t) => [t.file]);
        expect(offenders).toEqual([]);
      });

      then('[#834] no template runs `npm install -g npm@latest`', () => {
        const offenders = templates
          .filter((t) =>
            /npm\s+(install|i)\s+(-g|--global)\s+npm@latest/.test(t.contents),
          )
          .flatMap((t) => [t.file]);
        expect(offenders).toEqual([]);
      });
    });

    when('[t1] each plan-role aws credential step is read', () => {
      const planSteps = templates.flatMap((t) => {
        const workflow = yaml.parse(t.contents) as Workflow;
        return Object.values(workflow.jobs)
          .flatMap((job) => job.steps ?? [])
          .filter((step) =>
            step.uses?.startsWith('aws-actions/configure-aws-credentials@'),
          )
          .filter((step) =>
            step.with?.['role-to-assume']?.includes('creds-aws-role-arn-plan'),
          )
          .flatMap((step) => [{ file: t.file, step }]);
      });

      then('[#847] the templates carry plan-role steps', () => {
        expect(planSteps.length).toBeGreaterThanOrEqual(3);
      });

      then('[#847] each one names its session ci-plan-<run_id>', () => {
        const offenders = planSteps
          .filter(
            ({ step }) =>
              step.with?.['role-session-name'] !==
              'ci-plan-${{ github.run_id }}',
          )
          .flatMap(({ file }) => [file]);
        expect(offenders).toEqual([]);
      });
    });
  });

  given('[case2] the .declastruct.yml apply job', () => {
    const workflow = yaml.parse(
      fs.readFileSync(
        path.join(__dirname, 'best-practice/.github/workflows/.declastruct.yml'),
        'utf-8',
      ),
    ) as Workflow;
    const steps = workflow.jobs.apply?.steps ?? [];
    const indexOf = (name: string) =>
      steps.findIndex((step) => step.name === name);

    when('[t0] the order of the steps is read', () => {
      then('[#842] replan, compare, then apply, after the aws auth', () => {
        const auth = steps.findLastIndex((s) =>
          s.uses?.startsWith('aws-actions/configure-aws-credentials@'),
        );
        expect(auth).toBeGreaterThan(-1);
        expect(indexOf('declastruct replan')).toBeGreaterThan(auth);
        expect(indexOf('compare fresh plan to gate plan')).toBeGreaterThan(
          indexOf('declastruct replan'),
        );
        expect(indexOf('declastruct apply')).toBeGreaterThan(
          indexOf('compare fresh plan to gate plan'),
        );
      });

      then('[#842] apply runs the fresh plan, not the gate plan', () => {
        const apply = steps[indexOf('declastruct apply')]?.run ?? '';
        expect(apply).toContain('.plan.fresh.json');
        expect(apply).not.toMatch(/--plan \S+\.plan\.json/);
      });
    });

    when('[t1] the compare step runs against fixture plans', () => {
      const compareRun = (
        steps[indexOf('compare fresh plan to gate plan')]?.run ?? ''
      ).replace(/\$\{\{ inputs\.wish-path \}\}/g, 'wish.ts');

      const change = (slug: string, action: string) => ({
        forResource: { class: 'Widget', slug },
        action,
      });
      const run = (input: { gate: unknown[]; fresh: unknown[] }) => {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'declastruct-'));
        fs.writeFileSync(
          path.join(dir, 'wish.ts.plan.json'),
          JSON.stringify({ changes: input.gate }),
        );
        fs.writeFileSync(
          path.join(dir, 'wish.ts.plan.fresh.json'),
          JSON.stringify({ changes: input.fresh }),
        );
        const res = spawnSync('bash', ['-e', '-c', compareRun], { cwd: dir });
        return {
          code: res.status,
          out: `${res.stdout.toString()}${res.stderr.toString()}`,
        };
      };

      then('[#842] a fresh plan with a subset of the gate changes passes', () => {
        const res = run({
          gate: [change('a', 'CREATE'), change('b', 'CREATE')],
          fresh: [change('b', 'CREATE'), change('a', 'KEEP')],
        });
        expect(res.code).toEqual(0);
      });

      then('[#842] a fresh plan with a change the gate never showed halts', () => {
        const res = run({
          gate: [change('a', 'CREATE')],
          fresh: [change('a', 'CREATE'), change('c', 'DESTROY')],
        });
        expect(res.code).not.toEqual(0);
        expect(res.out).toContain(
          '✋ ConstraintError: plan has a change the gate never showed',
        );
        expect(res.out).toContain('Widget c DESTROY');
        expect(res.out).toContain('rerun all jobs');
        expect(res.out).toMatchSnapshot('the replan halt, an unshown destroy');
      });

      then('[#842] a gate create left half-made by a partial apply converges as an update', () => {
        const res = run({
          gate: [change('a', 'CREATE'), change('b', 'CREATE')],
          fresh: [change('a', 'UPDATE'), change('b', 'CREATE')],
        });
        expect(res.code).toEqual(0);
        expect(res.out).toContain('Widget a UPDATE');
      });

      then('[#842] a resource the gate showed as unchanged, now changed, halts', () => {
        const res = run({
          gate: [change('a', 'KEEP'), change('b', 'CREATE')],
          fresh: [change('a', 'UPDATE')],
        });
        expect(res.code).not.toEqual(0);
        expect(res.out).toContain(
          '✋ ConstraintError: plan has a change the gate never showed',
        );
        expect(res.out).toContain('unshown change: Widget a UPDATE');
        expect(res.out).toMatchSnapshot('the replan halt, a kept resource now changed');
      });

      then('[#842] a gate update that returns as a destroy halts', () => {
        const res = run({
          gate: [change('a', 'UPDATE')],
          fresh: [change('a', 'DESTROY')],
        });
        expect(res.code).not.toEqual(0);
        expect(res.out).toContain('unshown change: Widget a DESTROY');
        expect(res.out).toMatchSnapshot('the replan halt, an update now a destroy');
      });

      then('[#842] a gate update that returns as a replace halts', () => {
        const res = run({
          gate: [change('a', 'UPDATE')],
          fresh: [change('a', 'REPLACE')],
        });
        expect(res.code).not.toEqual(0);
        expect(res.out).toContain('unshown change: Widget a REPLACE');
        expect(res.out).toMatchSnapshot('the replan halt, an update now a replace');
      });

      then('[#842] a gate create that returns as a replace halts', () => {
        const res = run({
          gate: [change('a', 'CREATE')],
          fresh: [change('a', 'REPLACE')],
        });
        expect(res.code).not.toEqual(0);
        expect(res.out).toContain('unshown change: Widget a REPLACE');
        expect(res.out).toMatchSnapshot('the replan halt, a create now a replace');
      });
    });
  });
});
