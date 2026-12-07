import { readdirSync } from 'node:fs';

import { MalfunctionError } from 'helpful-errors';
import { given, then, useBeforeAll, when } from 'test-fns';

import { getAllSteps } from '../../.test/getAllSteps';
import { getAllTunnelSites } from '../../.test/getAllTunnelSites';
import { isTunnelStep } from '../../.test/isTunnelStep';

/**
 * .what = clamps the shipped cicd templates so every job that opens a vpc tunnel also closes it, in a
 *         step that always runs. per job: (1) the open carries `id: vpc-tunnel-open`; (2) one
 *         `vpc:tunnel:close` step follows, gated on the open's outcome and `always()`; (3) it is
 *         `continue-on-error` with a `timeout-minutes` cap; (4) it calls `--close` with the open's own
 *         `--env`; (5) it is the job's last step.
 * .why  = an open with no close leaks an ssm session to its 60m idle timeout. enough leaks fill the
 *         bastion and every tunnel then fails TargetNotConnected (ahbode incident, #970). absent this
 *         clamp, a new tunnel job or an edit to the gate reddens no template test.
 * .bound = it grades every shipped workflow template of every practice, by the text of each step's
 *          `run`. a tunnel opened through a package command or a composite action is out of its
 *          reach: an assumption, never a guarantee.
 * .teeth = drop a close, drop `always()`, drop `continue-on-error`, or move the close ahead of a later
 *          step, and the matched case reddens.
 * .note = integration by `rule.forbid.unit.remote-boundaries`: it reads shipped template files off the
 *         filesystem. no credential, no network. it reads each workflow through `asWorkflowParts`, the
 *         one yaml read of a workflow in this repo.
 */

// the close runs only when the open ran to a final outcome. an allowlist, so a skipped, absent, or
// unknown outcome never runs a close for an open that never ran
const CLOSE_GATE = `always() && contains(fromJSON('["success","failure","cancelled"]'), steps.vpc-tunnel-open.outcome)`;

/**
 * .what = the one step of a job that has the given name, or undefined when it is absent
 * .why  = an absent step then fails the assert on its fields, never passes by silence
 */
const getOneStep = (input: {
  job: unknown;
  name: string;
}): Record<string, unknown> | undefined =>
  getAllSteps({ job: input.job }).find((step) => step.name === input.name);

describe('vpc tunnel close guard: every tunnel open in a shipped template has an always-run close', () => {
  const scene = useBeforeAll(() => ({
    sites: getAllTunnelSites().flatMap((site) => [
      { ...site, label: `${site.practice}/${site.file}/${site.name}` },
    ]),
  }));

  given('[case1] the shipped workflow templates', () => {
    when('[t0] the jobs that open a tunnel are listed', () => {
      then('three tunnel jobs are found, which guards the cases below from vacuity', () => {
        // assure in deploy-sls, plan + apply in sql-schema-control. a fourth tunnel job fails here:
        // add it to this list and give it a close
        expect(scene.sites.flatMap((s) => [s.label])).toEqual([
          'cicd-service/.deploy-sls.yml/assure',
          'cicd-service/.sql-schema-control.yml/plan',
          'cicd-service/.sql-schema-control.yml/apply',
        ]);
      });
    });

    when('[t1] each tunnel job is read', () => {
      // each compared value carries its site, so a red case names the practice, file, and job
      then('the open carries the id the close gate reads', () => {
        for (const { label, job } of scene.sites) {
          expect({
            site: label,
            id: getOneStep({ job, name: 'vpc:tunnel:open' })?.id,
          }).toEqual({ site: label, id: 'vpc-tunnel-open' });
        }
      });

      then('one close follows the open, gated on its outcome and always()', () => {
        for (const { label, job } of scene.sites) {
          const closes = getAllSteps({ job }).filter(
            (step) => step.name === 'vpc:tunnel:close',
          );
          expect({ site: label, count: closes.length }).toEqual({
            site: label,
            count: 1,
          });
          expect({ site: label, gate: closes[0]?.if }).toEqual({
            site: label,
            gate: CLOSE_GATE,
          });
        }
      });

      then('the gate admits the outcomes where the open ran and no other', () => {
        // a truth table read off each shipped gate, with no copy of the github evaluator: the gate lists
        // the admitted outcomes as a json array, so each outcome is checked against that list. skipped
        // (the open never ran) and an empty outcome (an earlier step failed first) are not admitted
        for (const { label, job } of scene.sites) {
          const gate = String(getOneStep({ job, name: 'vpc:tunnel:close' })?.if);
          const admitted: string[] = JSON.parse(
            /fromJSON\('(\[.*?\])'\)/.exec(gate)?.[1] ?? '[]',
          );
          expect(
            ['success', 'failure', 'cancelled', 'skipped', ''].flatMap(
              (outcome) => [{ outcome, runs: admitted.includes(outcome) }],
            ),
          ).toEqual([
            { outcome: 'success', runs: true },
            { outcome: 'failure', runs: true },
            { outcome: 'cancelled', runs: true },
            { outcome: 'skipped', runs: false },
            { outcome: '', runs: false },
          ]);
          expect({ site: label, always: gate.startsWith('always() &&') }).toEqual(
            { site: label, always: true },
          );
        }
      });

      then('the close never fails the job and never hangs it', () => {
        for (const { label, job } of scene.sites) {
          const close = getOneStep({ job, name: 'vpc:tunnel:close' });
          expect({
            site: label,
            continueOnError: close?.['continue-on-error'],
            timeoutMinutes: close?.['timeout-minutes'],
          }).toEqual({
            site: label,
            continueOnError: true,
            timeoutMinutes: 2,
          });
        }
      });

      then('the close calls --close with the same --env as the open', () => {
        for (const { label, job } of scene.sites) {
          const open = getOneStep({ job, name: 'vpc:tunnel:open' });
          const close = getOneStep({ job, name: 'vpc:tunnel:close' });
          expect({ site: label, open: open?.run }).toEqual({
            site: label,
            open: 'npx rhx use.vpc.tunnel --env ${{ inputs.access }}',
          });
          expect({ site: label, close: close?.run }).toEqual({
            site: label,
            close: `${open?.run} --close`,
          });
        }
      });

      then('the close is the last step of its job', () => {
        // teeth: a step after the close would wait on a close that may run its full timeout
        for (const { label, job } of scene.sites) {
          expect({
            site: label,
            last: getAllSteps({ job }).slice(-1)[0]?.name,
          }).toEqual({ site: label, last: 'vpc:tunnel:close' });
        }
      });
    });
  });

  given('[case2] the close steps as a whole', () => {
    when('[t0] each close step is read from its template', () => {
      then('the close steps match snapshot, so a reworded step reddens', () => {
        const closes = scene.sites.flatMap((s) => [
          {
            site: s.label,
            step: getOneStep({ job: s.job, name: 'vpc:tunnel:close' }),
          },
        ]);
        expect(closes.length).toEqual(scene.sites.length);
        expect(closes.flatMap((c) => [c.step?.name])).toEqual(
          scene.sites.flatMap(() => ['vpc:tunnel:close']),
        );
        expect(closes).toMatchSnapshot('vpc tunnel close steps');
      });

      then('the steps from the open to the close match snapshot, so the close shows last, after the alarm', () => {
        // a reviewer reads the shape the run page shows; a step added or moved between the open and
        // the close reddens it, and an edit before the open does not
        const runs = scene.sites.flatMap((s) => {
          const steps = getAllSteps({ job: s.job });
          const openAt = steps.findIndex((step) => isTunnelStep({ step }));
          // a renamed or absent open would slice from -1; fail loud with the site named
          if (openAt < 0)
            throw new MalfunctionError('tunnel site has no open step', {
              site: s.label,
              hint: 'declare the open as a step that runs use.vpc.tunnel',
            });
          return [
            {
              site: s.label,
              steps: steps.slice(openAt).flatMap((step) => [step.name]),
            },
          ];
        });
        expect(runs.length).toEqual(scene.sites.length);
        expect(runs).toMatchSnapshot('vpc tunnel open-to-close steps');
      });
    });
  });

  given('[case3] the tunnel workflows as declapract files', () => {
    when('[t0] the directory of each tunnel workflow is read', () => {
      then('no declaration file sits beside it, so the whole file is an exact-match check', () => {
        // a declaration beside a workflow would loosen the check and drop the drift flag
        for (const { label, file, dir } of scene.sites) {
          expect({
            site: label,
            declarations: readdirSync(dir).filter((name) =>
              name.startsWith(`${file}.declapract`),
            ),
          }).toEqual({ site: label, declarations: [] });
        }
      });
    });
  });
});
