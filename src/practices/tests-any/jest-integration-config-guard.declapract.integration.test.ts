import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { executeApply } from 'declapract';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { getPlanOutputFromDeclapract } from '../../.test/getPlanOutputFromDeclapract';

/**
 * .what = proves through the real apply pipeline that each twin's `jest.integration.config.ts`
 *         declaration is wired: the template as shipped applies as a no-op, and a config that
 *         carries a repo addition is left as found and flagged for a manual fix (#821 #829 #849)
 * .why  = the declaration's unit tests call check and fix with a stand-in context; only the
 *         pipeline proves declapract emits it for this path, and that the real declared contents
 *         equal the shipped template, so an applied config never halts as one that differs
 * .teeth = let the fix write the template over an addition and [t1] rewrites the repo's entry;
 *          let the declared contents drift from the template and [t0] rewrites a clean config
 */
jest.setTimeout(5 * 60 * 1000);

const PRACTICES_DIR = join(__dirname, '..');

const TWINS = [
  { practice: 'tests-node', useCase: 'typescript-project' },
  { practice: 'tests-expo', useCase: 'app-react-native-expo' },
] as const;

/**
 * .what = a consumer repo of one use case, with the given integration config on disk
 */
const genRepo = (input: { slug: string; useCase: string; config: string }) => {
  const tempDir = genTempDir({
    slug: input.slug,
    symlink: [{ at: 'declarations', to: 'src' }],
  });
  writeFileSync(
    join(tempDir, 'declapract.use.yml'),
    `declarations: './'\nuseCase: ${input.useCase}\nvariables:\n  organizationName: 'test-org'\n  projectName: 'test-project'\n`,
  );
  writeFileSync(
    join(tempDir, 'declapract.declare.yml'),
    'declare:\n  examples: declarations/examples\n  practices: declarations/practices\n  use-cases: declarations/useCases.yml\n',
  );
  writeFileSync(join(tempDir, 'jest.integration.config.ts'), input.config);
  const read = () =>
    readFileSync(join(tempDir, 'jest.integration.config.ts'), 'utf-8');
  return { tempDir, read };
};

/**
 * .what = the template with one repo addition: an ignore entry of the repo's own
 */
const asConfigWithForeignIgnore = (input: { template: string }): string => {
  const withEntry = input.template.replace(
    /testPathIgnorePatterns:\s*\[/,
    "testPathIgnorePatterns: [\n    '/live/',",
  );
  if (withEntry === input.template)
    throw new Error('the template has no testPathIgnorePatterns list to add to');
  return withEntry;
};

describe('jest.integration.config.ts declaration, through the real pipeline', () => {
  TWINS.forEach((twin) =>
    given(`[case] ${twin.practice}`, () => {
      const template = readFileSync(
        join(PRACTICES_DIR, twin.practice, 'best-practice', 'jest.integration.config.ts'),
        'utf-8',
      );

      when('[t0] the config is the template as shipped', () => {
        const repo = genRepo({
          slug: `declapract-${twin.practice}-integration-config-clean`,
          useCase: twin.useCase,
          config: template,
        });
        const scene = useThen('apply the declaration', async () => {
          await executeApply({
            config: join(repo.tempDir, 'declapract.use.yml'),
            practice: twin.practice,
            file: 'jest.integration.config.ts',
          });
          return { after: repo.read() };
        });

        then('the apply is a no-op: zero bytes change', () => {
          expect(scene.after).toEqual(template);
        });
      });

      when('[t1] the config carries a repo ignore entry', () => {
        const config = asConfigWithForeignIgnore({ template });
        const repo = genRepo({
          slug: `declapract-${twin.practice}-integration-config-foreign`,
          useCase: twin.useCase,
          config,
        });
        const scene = useThen('apply, then plan', async () => {
          await executeApply({
            config: join(repo.tempDir, 'declapract.use.yml'),
            practice: twin.practice,
            file: 'jest.integration.config.ts',
          });
          const plan = await getPlanOutputFromDeclapract({
            config: join(repo.tempDir, 'declapract.use.yml'),
            practice: twin.practice,
          });
          return { after: repo.read(), plan };
        });

        then('[#829][#849] the apply leaves the config as found', () => {
          expect(scene.after).toEqual(config);
        });

        then('[#829][#849] the plan flags it for a manual fix, and names the entry and its seam', () => {
          const text = scene.plan.lines.join('\n');
          expect(text).toContain('[FIX_MANUAL] jest.integration.config.ts');
          expect(text).toContain("'/live/'");
          expect(text).toContain('jest.integration.excludes.ts');
        });

        then('[#829][#849] the refusal a human reads under the flag matches snapshot', () => {
          // the flag line and the lines beneath it, up to the next blank line: no durations, no other file
          const start = scene.plan.lines.findIndex((line) =>
            line.includes('[FIX_MANUAL] jest.integration.config.ts'),
          );
          const end = scene.plan.lines.findIndex((line, index) => index > start && line.trim() === '');
          const block = scene.plan.lines.slice(start, end === -1 ? undefined : end).join('\n');
          expect(start).toBeGreaterThanOrEqual(0);
          expect(block).toMatchSnapshot('the refusal a human reads');
        });
      });
    }),
  );
});
