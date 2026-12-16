import fs from 'fs/promises';
import path from 'node:path';

import { executeApply } from 'declapract';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { getPlanOutputFromDeclapract } from '../../.test/getPlanOutputFromDeclapract';

/**
 * .what = proves through the real apply pipeline that a package.json with an implicit `private`
 *         gains neither a blind `true` nor an inferred `false` ([#814][#817])
 * .why = provision-github fails closed on repo visibility. a public package that gets `true` cannot
 *        publish, and its repo flips private; a package that gets `false` opens on an inference
 *        (rule.forbid.fail-open-publicity). so only the owner chooses
 * .note = [case1] and [case2] scope the apply to `provision-github`, which shrinks `projectPractices`
 *         to it, so they prove the cases where the fix must leave the file as is. [case3] scopes by
 *         `file` alone, so the use case's `cicd-service` stays in `projectPractices` and the one write
 *         branch runs through the real pipeline
 * .teeth = let the fix write any value for a public publishConfig and [case2] reddens; drop the
 *          cicd-service branch and [case3] reddens
 */
jest.setTimeout(5 * 60 * 1000);

/**
 * .what = a package.json with each dependency's version replaced by a marker
 * .why = a file-scoped apply writes an absent dep's raw `@declapract{check.minVersion(…)}` on the
 *        first pass and pins it on the second (#816, ehmpathy/declapract#118); only the version
 *        values churn, so the rest of the file can be compared as a fixed point
 */
const asPackageJsonWithDepVersionsMasked = (input: { contents: string }) => {
  const pkg = JSON.parse(input.contents) as Record<string, unknown>;
  const asMasked = (deps: unknown) =>
    deps && typeof deps === 'object'
      ? Object.fromEntries(Array.from(Object.keys(deps), (name) => [name, '<version>']))
      : deps;
  return {
    ...pkg,
    dependencies: asMasked(pkg.dependencies),
    devDependencies: asMasked(pkg.devDependencies),
  };
};

describe('provision-github implicit-package-privacy', () => {
  const genRepo = (input: {
    fixture: string;
    slug: string;
    practice: 'provision-github' | null;
  }) => {
    const tempDir = genTempDir({
      slug: input.slug,
      clone: `./src/practices/provision-github/.test/assets/${input.fixture}`,
      symlink: [{ at: 'declarations', to: 'src' }],
    });
    const read = () => fs.readFile(path.join(tempDir, 'package.json'), 'utf-8');
    const apply = () =>
      executeApply({
        config: path.join(tempDir, 'declapract.use.yml'),
        ...(input.practice ? { practice: input.practice } : {}),
        file: 'package.json',
      });
    return { read, apply, tempDir };
  };

  given('[case1] a repo whose package.json omits private, with no signal', () => {
    const { read, apply } = genRepo({
      fixture: 'demo-repo-implicit-privacy',
      slug: 'declapract-provision-github-implicit-privacy',
      practice: 'provision-github',
    });

    when('[t0] the input, before any fix', () => {
      then('package.json has no private key', async () => {
        const before = await read();
        expect(JSON.parse(before)).not.toHaveProperty('private');
        expect(before).toMatchSnapshot('package.json — before');
      });
    });

    when('[t1] apply runs', () => {
      const scene = useThen('apply the declarations', async () => {
        const before = await read();
        await apply();
        return { before, after: await read() };
      });

      then('[#814][#817] the file is as it was: no blind private: true', () => {
        expect(JSON.parse(scene.after)).not.toHaveProperty('private');
        expect(scene.after).toEqual(scene.before);
      });
    });
  });

  given('[case2] a repo whose package.json omits private, and publishes with access public', () => {
    const repo = genRepo({
      fixture: 'demo-repo-public-publish-config',
      slug: 'declapract-provision-github-public-publish-config',
      practice: 'provision-github',
    });
    const { read, apply } = repo;

    when('[t0] the input, before any fix', () => {
      then('package.json has no private key', async () => {
        const before = await read();
        expect(JSON.parse(before)).not.toHaveProperty('private');
        expect(before).toMatchSnapshot('package.json — before');
      });
    });

    when('[t1] apply runs', () => {
      const scene = useThen('apply the declarations', async () => {
        const before = await read();
        await apply();
        return { before, after: await read() };
      });

      // a public sign is never an opt-in (rule.forbid.fail-open-publicity): only the owner writes `false`
      then('[#814][#817] the file is as it was: neither private: true nor private: false', () => {
        expect(JSON.parse(scene.after)).not.toHaveProperty('private');
        expect(scene.after).toEqual(scene.before);
      });
    });

    when('[t2] the plan runs after the apply', () => {
      // .teeth = let the unknowable check pass a public sign and no flag prints; the left-as-found
      //          file alone would read the same as a silent miss
      const plan = useThen('plan', async () =>
        getPlanOutputFromDeclapract({
          config: path.join(repo.tempDir, 'declapract.use.yml'),
          practice: 'provision-github',
        }),
      );

      then('[#814][#817] the owner is asked to choose: package.json is flagged for a manual fix', () => {
        expect(plan.lines.join('\n')).toContain('implicit-package-privacy-unknowable');
        const flags = Array.from(
          plan.lines.filter((line) => /^\s*\* \[FIX_(AUTOMATIC|MANUAL)\] package\.json/.test(line)),
          (line) => line.trim(),
        );
        expect(flags).toEqual(['* [FIX_MANUAL] package.json']);
      });

      then('[#814][#817] the plan an adopter reads for that file matches snapshot', () => {
        const planText = plan.lines
          .filter((line) => !/^\s*$/.test(line))
          .join('\n')
          .replaceAll(repo.tempDir, '<repo>')
          .replace(/^\s*> took [\d.]+ seconds\n/gm, ''); // declapract prints an eval time; it varies per run
        expect(planText).toMatchSnapshot('plan — after apply');
      });
    });
  });

  given('[case3] a service repo (its use case carries cicd-service) whose package.json omits private', () => {
    const { read, apply } = genRepo({
      fixture: 'demo-repo-implicit-privacy-service',
      slug: 'declapract-provision-github-implicit-privacy-service',
      practice: null,
    });

    when('[t1] apply runs, scoped by file alone', () => {
      const scene = useThen('apply the declarations', async () => {
        const before = await read();
        await apply();
        return { before, after: await read() };
      });

      then('[#814][#817] a service never publishes, so private: true is backfilled', () => {
        expect(JSON.parse(scene.before)).not.toHaveProperty('private');
        expect(JSON.parse(scene.after)).toHaveProperty('private', true);
      });

      then('[#814][#817] private sits directly before version, and the file ends in a newline', () => {
        const keys = Object.keys(JSON.parse(scene.after));
        expect(keys[keys.indexOf('version') - 1]).toEqual('private');
        expect(scene.after.endsWith('}\n')).toBe(true);
      });

      // the head alone, `{` through `version`: the rest is what other practices write, and would churn
      // this snap on each unrelated template bump
      then('[#814][#817] the head of the file after apply matches snapshot', () => {
        const lines = scene.after.split('\n');
        const head = lines.slice(0, lines.findIndex((line) => line.includes('"version":')) + 1);
        expect(head.join('\n')).toMatchSnapshot('package.json — after, head');
      });

      // .note = this pins the extant upstream defect so the path stays visible: it reddens once
      //         declapract's CONTAINS fix writes the floor version (ehmpathy/declapract#118). on red,
      //         retire this then and lean on vision case=2 [t2], the cured path (fulcrum F1)
      then('[#816] an absent templated dep is written as its raw @declapract{…} value, until declapract#118 ships', () => {
        expect(scene.before).not.toContain('@declapract{');
        expect(scene.after).toContain('@declapract{check.minVersion(');
      });
    });

    // the whole-file bytes are not compared across passes: a file-scoped apply runs every practice that
    // declares package.json, and the first pass writes each absent dep's raw `@declapract{check.minVersion(…)}`,
    // which the second pins (#816, ehmpathy/declapract#118). this asserts the shape the privacy fix owns
    when('[t2] apply runs a second time', () => {
      const scene = useThen('a second apply over its own output', async () => {
        const before = await read();
        await apply();
        return { before, after: await read() };
      });

      then('[#814][#817] the second pass is a fixed point: key order, scripts, and every value but dep versions', () => {
        const before = asPackageJsonWithDepVersionsMasked({ contents: scene.before });
        const after = asPackageJsonWithDepVersionsMasked({ contents: scene.after });
        expect(Object.keys(after)).toEqual(Object.keys(before));
        expect(after.scripts).toEqual(before.scripts);
        expect(after).toEqual(before);
      });

      then('[#814][#817] private stays true: the backfill converges', () => {
        expect(JSON.parse(scene.after)).toHaveProperty('private', true);
      });

      then('[#814][#817] private still sits directly before version, once, and the file ends in a newline', () => {
        const keys = Object.keys(JSON.parse(scene.after));
        expect(keys[keys.indexOf('version') - 1]).toEqual('private');
        expect(scene.after.match(/"private":/g)).toHaveLength(1);
        expect(scene.after.endsWith('}\n')).toBe(true);
      });
    });
  });
});
