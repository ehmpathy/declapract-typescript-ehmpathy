import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { ConstraintError } from 'helpful-errors';
import { genTempDir, getError, given, then, useBeforeAll, when } from 'test-fns';

import { getModuleExportsFromTsSource } from '../../utils/getModuleExportsFromTsSource';

/**
 * .what = clamps #821: the integration prepare runs an optional repo-local
 *         `jest.integration.prepare.repo.ts`, so a repo's own globalSetup survives every upgrade;
 *         and the seam is a no-op when the file is absent
 * .why  = the prepare template is checked EQUALS and rewritten whole on each apply, so a repo setup
 *         wired INTO it (the advice the #821 refusal gave) lasted one upgrade, then stopped in silence
 * .teeth = drop the seam from a prepare and the present case never calls the repo setup
 * .why integration = evaluates the shipped prepare source, with its leaves stood in by recorders, and
 *         the repo file read from a real fixture dir through the same source evaluator
 */
const TWINS = [
  { name: 'tests-node', practice: 'tests-node', order: ['wake', 'keyrack', 'repo', 'autoprune'] },
  { name: 'tests-expo', practice: 'tests-expo', order: ['wake', 'repo', 'autoprune'] },
];

/**
 * .what = run the shipped integration prepare at a fixture root, and return the order its setups ran
 */
const runPrepare = async (input: { practice: string; slug: string; repoSource: string | null }) => {
  const rootDir = realpathSync(genTempDir({ slug: `jest-prepare-${input.practice}-${input.slug}` }));
  if (input.repoSource !== null)
    writeFileSync(join(rootDir, 'jest.integration.prepare.repo.ts'), input.repoSource);

  const calls: string[] = [];
  const source = readFileSync(
    join(__dirname, '..', input.practice, 'best-practice', 'jest.integration.prepare.ts'),
    'utf-8',
  );
  const { default: prepare } = getModuleExportsFromTsSource<{
    default: (globalConfig: { globalTeardown: string | null }) => Promise<void>;
  }>({
    source: `const __dirname = ${JSON.stringify(rootDir)};\n${source}`,
    requireStub: (id) => {
      if (id === 'node:fs') return { existsSync };
      if (id === 'node:path') return { join };
      if (id === 'helpful-errors') return { ConstraintError };
      // a default import transpiles through `__importDefault`, which reads `default` only off an es module
      if (id === 'test-fns/autoprune.setup.jest')
        return { __esModule: true, default: async () => void calls.push('autoprune') };
      if (id === './src/.test/useWakeOfLivedb')
        return { useWakeOfLivedb: async () => void calls.push('wake') };
      if (id === './src/.test/useKeyrack') return { useKeyrack: () => void calls.push('keyrack') };
      if (id.endsWith('jest.integration.prepare.repo.ts'))
        return getModuleExportsFromTsSource({
          source: readFileSync(id, 'utf-8'),
          requireStub: (inner) => {
            if (inner === 'calls') return { calls };
            throw new Error(`the repo prepare has no stub for require('${inner}')`);
          },
        });
      throw new Error(`no stub for require('${id}')`);
    },
  });
  if (!prepare) throw new Error('the prepare template has no default export');
  await prepare({ globalTeardown: 'test-fns/autoprune.teardown.jest' });
  return { calls };
};

const REPO_SOURCE = "import { calls } from 'calls';\nexport default async (): Promise<void> => { calls.push('repo'); };\n";

describe('jest.integration.prepare.repo.ts seam', () => {
  for (const twin of TWINS) {
    given(`[case] the ${twin.name} integration prepare`, () => {
      when('[t0] the repo has a jest.integration.prepare.repo.ts', () => {
        const scene = useBeforeAll(async () =>
          runPrepare({ practice: twin.practice, slug: 'present', repoSource: REPO_SOURCE }),
        );

        then('[#821] the repo setup runs, before autoprune mints the run id', () => {
          expect(scene.calls).toEqual(twin.order);
        });
      });

      when('[t1] the repo has no jest.integration.prepare.repo.ts', () => {
        const scene = useBeforeAll(async () =>
          runPrepare({ practice: twin.practice, slug: 'absent', repoSource: null }),
        );

        then('[#821] the seam is a no-op: only the practice setups run', () => {
          expect(scene.calls).toEqual(twin.order.filter((call) => call !== 'repo'));
        });
      });

      when('[t2] the repo jest.integration.prepare.repo.ts exports no function', () => {
        then('[#821] the prepare refuses it, named, rather than skip the repo setup in silence', async () => {
          const error = await getError(async () =>
            runPrepare({ practice: twin.practice, slug: 'string', repoSource: "export default 'seed';\n" }),
          );
          expect(error).toBeInstanceOf(ConstraintError);
          expect(error.message).toContain('jest.integration.prepare.repo.ts must default-export an async setup function');
          // the full block a human reads, with the temp repo path masked
          expect(
            error.message.replace(/\/[^"\s]*\/(jest\.integration\.[a-z.]+\.ts)/g, '<repo>/$1'),
          ).toMatchSnapshot('the refusal a human reads');
        });
      });
    });
  }
});
