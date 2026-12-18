import fs from 'fs/promises';
import path from 'node:path';

import { executeApply } from 'declapract';
import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

// executeApply is slow (full usecase evaluation), so widen the jest budget
jest.setTimeout(180_000);

/**
 * .what = end-to-end proof of the `declastruct-aws` floor of the cicd-service practice, run through
 *   the real declapract apply against a genTempDir consumer
 * .why = the floor is one template line, `check.minVersion('1.13.3')`. only a real apply proves the
 *   line parses, lifts a lower pin, and keeps an equal, higher, or linked pin
 * .note = an absent key is not a case: declapract writes the raw template text for it, a defect of
 *   the engine's absent-key path, caught as a dream
 * .note = the apply is scoped by `file` only, never by `practice`, as in the provision.yml pipeline test
 */

const FIXTURE = './src/practices/cicd-service/.test/assets/demo-repo-service';
const DECLARATIONS_MIRROR = './src/.test/assets/cicd-service/declarations';
const FLOOR = '1.13.3';

const OTHER_FLOORS = {
  declastruct: '1.9.2',
  'declastruct-unix-network': '1.1.0',
};

const TEST_CASES: {
  description: string;
  given: { devDependencies: Record<string, string> };
  expect: { declastructAws: string };
}[] = [
  {
    description: 'a pin below the floor is lifted to the floor',
    given: { devDependencies: { 'declastruct-aws': '1.11.0', ...OTHER_FLOORS } },
    expect: { declastructAws: FLOOR },
  },
  {
    description: 'a pin at the floor is kept',
    given: { devDependencies: { 'declastruct-aws': FLOOR, ...OTHER_FLOORS } },
    expect: { declastructAws: FLOOR },
  },
  {
    description: 'a pin above the floor is kept',
    given: { devDependencies: { 'declastruct-aws': '1.14.0', ...OTHER_FLOORS } },
    expect: { declastructAws: '1.14.0' },
  },
  {
    description: 'a linked pin is kept',
    given: {
      devDependencies: { 'declastruct-aws': 'link:../declastruct-aws', ...OTHER_FLOORS },
    },
    expect: { declastructAws: 'link:../declastruct-aws' },
  },
];

describe('cicd-service declastruct-aws floor, end to end', () => {
  TEST_CASES.forEach((thisCase, index) =>
    given(`[case${index + 1}] ${thisCase.description}`, () => {
      const tempDir = genTempDir({
        slug: `declapract-cicd-service-declastruct-aws-floor-${index + 1}`,
        clone: FIXTURE,
        symlink: [
          { at: 'declarations', to: DECLARATIONS_MIRROR },
          { at: 'node_modules', to: 'node_modules' },
        ],
      });

      // the scene: a consumer package.json that carries the pins of the case
      const pkgPath = path.join(tempDir, 'package.json');
      const seeded = JSON.stringify(
        {
          name: 'test-project',
          version: '1.0.0',
          devDependencies: thisCase.given.devDependencies,
        },
        null,
        2,
      );
      beforeAll(async () => {
        await fs.writeFile(pkgPath, seeded);
      });

      when('[t0] the cicd-service declaration is applied', () => {
        const emitted = useBeforeAll(async () => {
          await executeApply({
            config: path.join(tempDir, 'declapract.use.rds.yml'),
            file: 'package.json',
          });
          return JSON.parse(await fs.readFile(pkgPath, 'utf-8'));
        }, 170_000);

        then(`declastruct-aws reads ${thisCase.expect.declastructAws}`, () => {
          expect(emitted.devDependencies['declastruct-aws']).toEqual(
            thisCase.expect.declastructAws,
          );
        });

        then('the three pins of the file are as snapped, before and after', () => {
          // the other keys of the file carry the raw template text of other floors (the absent-key
          // defect), so the snapshot reads the three pins this test seeds and the apply may touch
          const asPins = (input: { devDependencies: Record<string, string> }) =>
            Object.fromEntries(
              Object.entries(input.devDependencies).filter(([name]) =>
                ['declastruct-aws', ...Object.keys(OTHER_FLOORS)].includes(name),
              ),
            );
          expect(asPins(JSON.parse(seeded))).toMatchSnapshot('pins before');
          expect(asPins(emitted)).toMatchSnapshot('pins after');
        });
      });
    }),
  );
});
