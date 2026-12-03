import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { FileCheckContext, FileFixContext } from 'declapract';
import { given, then, when } from 'test-fns';

import * as expoDeclaration from '../tests-expo/best-practice/jest.integration.config.ts.declapract';
import * as nodeDeclaration from './best-practice/jest.integration.config.ts.declapract';

/**
 * .what = clamps #821: an integration config whose globalSetup is a repo's own file is refused with a
 *         ConstraintError that names the file and the fix, and plans as manual (the fix changes naught)
 * .why  = the template sets `globalSetup: './jest.integration.prepare.ts'`, which replaced a repo's own
 *         setup in silence; its wake stopped, and a cold-start flake returned
 * .teeth = drop the check and the foreign case does not throw; let the fix write the template and the
 *          manual case reddens, since declapract would plan an auto-fix that drops the file
 * .note = the subject is the declaration beside each template. the context is a stand-in: the check and
 *         fix read only `relativeFilePath` and `declaredFileContents`, and the `as unknown as` is
 *         confined to this one helper (rule.forbid.as-cast).
 */
const asContext = <T>(input: { declared: string }): T =>
  ({
    relativeFilePath: 'jest.integration.config.ts',
    declaredFileContents: input.declared,
  }) as unknown as T;

const TWINS = [
  { name: 'tests-node', declaration: nodeDeclaration, dir: join(__dirname, 'best-practice') },
  {
    name: 'tests-expo',
    declaration: expoDeclaration,
    dir: join(__dirname, '..', 'tests-expo', 'best-practice'),
  },
];

describe('jest.integration.config.ts globalSetup (#821)', () => {
  for (const twin of TWINS) {
    given(`[case] ${twin.name}`, () => {
      const declared = readFileSync(join(twin.dir, 'jest.integration.config.ts'), 'utf-8');
      const withSetup = (value: string) =>
        declared.replace("globalSetup: './jest.integration.prepare.ts'", `globalSetup: ${value}`);
      const check = async (contents: string | null) =>
        twin.declaration.check(contents, asContext<FileCheckContext>({ declared }));
      const fix = async (contents: string | null) =>
        twin.declaration.fix(contents, asContext<FileFixContext>({ declared }));

      when('[t0] the config is the template as shipped', () => {
        then('the check passes', async () => {
          await check(declared);
        });
      });

      when('[t1] the config points globalSetup at a repo file', () => {
        const foreign = withSetup("'./jest.integration.setup.ts'");

        then('[#821] the check refuses, names the file, and names the fix', async () => {
          const error = await check(foreign).catch((thrown) => thrown);
          expect(error).toBeInstanceOf(Error);
          expect(error.constructor.name).toEqual('ConstraintError');
          expect(error.message).toContain('./jest.integration.setup.ts');
          // the cure names the seam an upgrade never writes, so the move survives the next apply
          expect(error.message).toContain('jest.integration.prepare.repo.ts');
          expect(error.message).toContain('jest.integration.prepare.ts');
          // declapract's plan prints a failed check's message as its reason, under the flag line
          expect(error.message).toMatchSnapshot('the reason the plan prints');
        });

        then('[#821] the plan is manual: the fix leaves the repo file as found', async () => {
          const fixed = await fix(foreign);
          expect(fixed.contents).toEqual(foreign);
          expect(fixed.contents).toContain('jest.integration.setup.ts');
        });
      });

      when('[t1.1] the config adds its own testPathIgnorePatterns entry', () => {
        // .teeth = drop the ignore check and the fix writes the template; the repo's live-api suite runs on ci
        const added = declared.replace("'/node_modules/',", "'/node_modules/', '/src/contract/.*real',");

        then('[#829][#849] the check refuses, names the entry, and names the excludes seam', async () => {
          expect(added).not.toEqual(declared);
          const error = await check(added).catch((thrown) => thrown);
          expect(error.constructor.name).toEqual('ConstraintError');
          expect(error.message).toContain("'/src/contract/.*real'");
          expect(error.message).toContain('jest.integration.excludes.ts');
          expect(error.message).toMatchSnapshot('the reason the plan prints');
        });

        then('[#829][#849] the plan is manual: the fix leaves the repo file as found', async () => {
          expect((await fix(added)).contents).toEqual(added);
        });
      });

      when('[t1.2] the config points globalTeardown at a repo cleanup', () => {
        // .teeth = drop the teardown read and the fix writes the autoprune teardown; the repo's seed outlives the run
        const cleanup = declared.replace(
          "globalTeardown: 'test-fns/autoprune.teardown.jest'",
          "globalTeardown: './jest.integration.cleanup.ts'",
        );

        then('the check refuses, names the file, and names the move that keeps every upgrade', async () => {
          expect(cleanup).not.toEqual(declared);
          const error = await check(cleanup).catch((thrown) => thrown);
          expect(error.constructor.name).toEqual('ConstraintError');
          expect(error.message).toContain('./jest.integration.cleanup.ts');
          expect(error.message).toContain('afterAll');
          expect(error.message).toContain('drop globalTeardown from this file');
          expect(error.message).toMatchSnapshot('the reason the plan prints');
        });

        then('the plan is manual: the fix leaves the repo file as found', async () => {
          expect((await fix(cleanup)).contents).toEqual(cleanup);
        });
      });

      when('[t1.3] the config adds a key no template sets, beside a foreign ignore entry', () => {
        // .teeth = drop the key read and the fix writes the template; the repo's testTimeout drops in silence
        const added = declared
          .replace("  verbose: true,", '  verbose: true,\n  testTimeout: 90000,')
          .replace("'/node_modules/',", "'/node_modules/', '/src/contract/.*real',");

        then('the check names every addition in one refusal', async () => {
          expect(added).toContain('testTimeout: 90000');
          const error = await check(added).catch((thrown) => thrown);
          expect(error.constructor.name).toEqual('ConstraintError');
          expect(error.message).toContain('testTimeout');
          expect(error.message).toContain("'/src/contract/.*real'");
          expect(error.message).toMatchSnapshot('the reason the plan prints');
        });

        then('the plan is manual: the fix leaves the repo file as found', async () => {
          expect((await fix(added)).contents).toEqual(added);
        });
      });

      when('[t1.4] the config is a module.exports object, which the guard cannot read', () => {
        // .teeth = read an unreadable config as empty and the fix writes the template over each addition it carries
        const unreadable = `module.exports = {\n  testTimeout: 90000,\n  globalSetup: './jest.wake.ts',\n};\n`;

        then('the check refuses, and says the config could not be read', async () => {
          const error = await check(unreadable).catch((thrown) => thrown);
          expect(error.constructor.name).toEqual('ConstraintError');
          expect(error.message).toContain('the config could not be read');
          expect(error.message).toMatchSnapshot('the reason the plan prints');
        });

        then('the plan is manual: the fix leaves the repo file as found', async () => {
          expect((await fix(unreadable)).contents).toEqual(unreadable);
        });
      });

      when('[t1.5] the declared template itself cannot be read', () => {
        // .teeth = read an unreadable template as empty and the check blames the repo for every key it sets
        const unreadableTemplate = `module.exports = {};\n`;

        then('the check fails as a malfunction of the practice, never a repo refusal', async () => {
          const error = await (async () =>
            twin.declaration.check(
              declared,
              asContext<FileCheckContext>({ declared: unreadableTemplate }),
            ))().catch((thrown: Error) => thrown);
          expect(error?.constructor.name).toEqual('MalfunctionError');
          expect(error?.message).toContain('the declared jest integration template could not be read');
        });
      });

      when('[t2] the config is a drifted copy of the template, with the practice prepare file', () => {
        const drifted = `${declared}\n// drift\n`;

        then('the check refuses, and the fix writes the template', async () => {
          await expect(check(drifted)).rejects.toThrow('differs from the declared template');
          expect((await fix(drifted)).contents).toEqual(declared);
        });
      });

      when('[t3] the config sets the bare autoprune setup the template once shipped', () => {
        const old = withSetup("'test-fns/autoprune.setup.jest'");

        then('it is not foreign: the fix writes the template', async () => {
          expect((await fix(old)).contents).toEqual(declared);
        });
      });

      when('[t4] the config is absent', () => {
        then('the check refuses, and the fix writes the template', async () => {
          await expect(check(null)).rejects.toThrow('differs from the declared template');
          expect((await fix(null)).contents).toEqual(declared);
        });
      });

      when('[t5] a repo file is named only in a comment', () => {
        const commented = declared.replace(
          '  globalTeardown:',
          "  // globalSetup: './jest.integration.setup.ts',\n  globalTeardown:",
        );

        then('it is not read as foreign', async () => {
          expect((await fix(commented)).contents).toEqual(declared);
        });
      });

      when('[t6] the config points globalSetup at a computed path, not a string literal', () => {
        const computed = withSetup("path.join(__dirname, 'jest.integration.wake.ts')");

        then('[#821] the check refuses and names the expression, rather than read no setup and drop it', async () => {
          const error = await check(computed).catch((thrown) => thrown);
          expect(error.constructor.name).toEqual('ConstraintError');
          expect(error.message).toContain("path.join(__dirname, 'jest.integration.wake.ts')");
          expect(error.message).toContain('jest.integration.prepare.repo.ts');
        });

        then('[#821] the plan is manual: the fix leaves the repo file as found', async () => {
          expect((await fix(computed)).contents).toEqual(computed);
        });
      });

      when('[t7] the config sets globalSetup to undefined', () => {
        const unset = withSetup('undefined');

        then('it names no repo setup, so the fix writes the template', async () => {
          expect((await fix(unset)).contents).toEqual(declared);
        });
      });
    });
  }
});
