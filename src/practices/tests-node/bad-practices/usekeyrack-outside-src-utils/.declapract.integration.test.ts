import fs from 'fs/promises';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

import { executeApply } from 'declapract';
import { given, then, useThen, when } from 'test-fns';

import { getPlanOutputFromDeclapract } from '../../../../.test/getPlanOutputFromDeclapract';
import { genTempRepoWithDeclarationsOutside } from '../../../../utils/genTempRepoWithDeclarationsOutside';

/**
 * .what = end-to-end proof of #734: an upgrade converges every `useKeyrack` copy onto the one the
 *   tests-node practice ships at `src/infra/useKeyrack.prep.ts`, run through the real declapract apply
 *   against a genTempDir clone of a consumer repo per adopter kind
 * .why  = the converge deletes files and rewrites imports in files other than the one it deletes.
 *   only the pipeline proves declapract matches `src/**` to each copy and caller, that the
 *   best-practice adds the practice copy beside the removal, and that a second apply is a no-op
 *   (`rule.require.declapract-integration-tests`)
 * .note = the apply runs the whole tests-node practice, so the tree after it carries the other
 *   tests-node templates too; the assertions target only the `useKeyrack` files and their importers
 */

const ASSETS = './src/practices/tests-node/bad-practices/usekeyrack-outside-src-utils/.test/assets';
const TEMPLATE = path.join(__dirname, '..', '..', 'best-practice', 'src', 'infra', 'useKeyrack.prep.ts');

/**
 * .what = the lines of a `useKeyrack` copy that set the access a bare call sources when `ACCESS` is unset
 * .why  = a hand copy defaults a bare call to `prep`; the practice copy defaults it to `test`. a reviewer
 *         reads that move in a two-line snapshot, where the whole file would bury it
 */
const getAccessDefaultLines = (input: { contents: string }): string[] =>
  input.contents
    .split('\n')
    .filter((line) => /ACCESS\s*\?\?/.test(line) && !/^\s*(\*|\/\/)/.test(line));

/**
 * .what = a clone of one demo repo, with read + apply bound to it
 * .why  = each case drives the real declapract pipeline over its own adopter-shaped tree, so no
 *         case sees another's apply
 */
const useDemoRepo = (input: { demo: string }) => {
  const tempDir = genTempRepoWithDeclarationsOutside({
    slug: `declapract-usekeyrack-${input.demo}`,
    clone: `${ASSETS}/${input.demo}`,
    declarations: './src/.test/assets/usekeyrack/declarations',
    symlink: [],
  });
  const read = (relativePath: string) =>
    fs.readFile(path.join(tempDir, relativePath), 'utf-8');
  const readAll = (relativePaths: string[]) =>
    Promise.all(Array.from(relativePaths, (relativePath) => read(relativePath)));
  const exists = (relativePath: string) => existsSync(path.join(tempDir, relativePath));
  const apply = () =>
    executeApply({
      config: path.join(tempDir, 'declapract.use.yml'),
      practice: 'tests-node',
    });
  const plan = async () => {
    const output = await getPlanOutputFromDeclapract({
      config: path.join(tempDir, 'declapract.use.yml'),
      practice: 'tests-node',
    });

    // keep the flag line of each useKeyrack file the plan flags, and the slug line beneath it when one follows
    return output.lines.flatMap((line, index) => {
      const isFlagged =
        /^ {2}\* \[FIX_AUTOMATIC\] src\/(\.test|utils|infra)\/useKeyrack(\.prep)?(\.test)?\.ts$/.test(line);
      if (!isFlagged) return [];
      const lineNext = output.lines[index + 1] ?? '';
      return lineNext.startsWith('    ✕') ? [line, lineNext] : [line];
    });
  };
  return { read, readAll, exists, apply, plan };
};

describe('tests-node useKeyrack converge (#734)', () => {
  given('[case1] a fresh repo with no useKeyrack copy', () => {
    const repo = useDemoRepo({ demo: 'demo-repo-fresh' });

    when('[t0b] the plan a crew reads at upgrade is printed', () => {
      const result = useThen('the plan prints', async () => ({
        planLines: await repo.plan(),
      }));

      then('the useKeyrack plan lines match snapshot', () => {
        expect(result.planLines.length).toBeGreaterThan(0);
        expect(result.planLines).toMatchSnapshot('plan lines — before any fix');
      });
    });

    when('[t0] the tests-node practice is applied', () => {
      const result = useThen('the apply succeeds', async () => {
        await repo.apply();
        return {
          practiceCopy: await repo.read('src/infra/useKeyrack.prep.ts'),
          template: await fs.readFile(TEMPLATE, 'utf-8'),
          prepare: await repo.read('jest.integration.prepare.ts'),
          prepareAcceptance: await repo.read('jest.acceptance.prepare.ts'),
        };
      });

      then('src/infra/useKeyrack.prep.ts is the practice template, byte for byte', () => {
        expect(result.practiceCopy).toEqual(result.template);
      });

      then('src/.test/useKeyrack.ts does not exist', () => {
        expect(repo.exists('src/.test/useKeyrack.ts')).toEqual(false);
      });

      then('both jest prepares import it from src/utils', () => {
        expect(result.prepare).toContain("from './src/infra/useKeyrack.prep'");
        expect(result.prepareAcceptance).toContain("from './src/infra/useKeyrack.prep'");
      });

      then('the jest acceptance prepare matches snapshot', () => {
        expect(result.prepareAcceptance).toMatchSnapshot('jest.acceptance.prepare.ts — after');
      });

      then('the jest integration prepare matches snapshot', () => {
        expect(result.prepare).toContain("from './src/infra/useKeyrack.prep'");
        expect(result.prepare).toMatchSnapshot('jest.integration.prepare.ts — after');
      });
    });

    when('[t1] the practice is applied a second time', () => {
      const result = useThen('the second apply succeeds', async () => {
        const before = await repo.readAll(['src/infra/useKeyrack.prep.ts', 'jest.integration.prepare.ts']);
        await repo.apply();
        return {
          before,
          after: await repo.readAll(['src/infra/useKeyrack.prep.ts', 'jest.integration.prepare.ts']),
          planLinesAfter: await repo.plan(),
        };
      });

      then('it changes neither the practice copy nor the jest prepare', () => {
        expect(result.after).toEqual(result.before);
      });

      then('the plan after the apply flags no useKeyrack file', () => {
        expect(result.planLinesAfter).toEqual([]);
      });
    });
  });

  given('[case2] a repo with the practice copy at src/.test/', () => {
    const repo = useDemoRepo({ demo: 'demo-repo-practice-copy' });

    when('[t0] the input (before any fix)', () => {
      then('the files that name the old copy match snapshot', async () => {
        const localTest = await repo.read('src/.test/useKeyrack.test.ts');
        const prepare = await repo.read('jest.integration.prepare.ts');
        expect(localTest).toContain("from './useKeyrack'");
        expect(prepare).toContain("from './src/.test/useKeyrack'");
        expect(localTest).toMatchSnapshot('src/.test/useKeyrack.test.ts — before');
        expect(prepare).toMatchSnapshot('jest.integration.prepare.ts — before');
      });
    });

    when('[t0b] the plan a crew reads at upgrade is printed', () => {
      const result = useThen('the plan prints', async () => ({
        planLines: await repo.plan(),
      }));

      then('the useKeyrack plan lines match snapshot', () => {
        expect(result.planLines.length).toBeGreaterThan(0);
        expect(result.planLines).toMatchSnapshot('plan lines — before any fix');
      });
    });

    when('[t1] the tests-node practice is applied', () => {
      const result = useThen('the apply succeeds', async () => {
        await repo.apply();
        return {
          localTest: await repo.read('src/.test/useKeyrack.test.ts'),
          prepare: await repo.read('jest.integration.prepare.ts'),
        };
      });

      then('the old copy is removed and the practice copy is added', () => {
        expect(repo.exists('src/.test/useKeyrack.ts')).toEqual(false);
        expect(repo.exists('src/infra/useKeyrack.prep.ts')).toEqual(true);
      });

      then('the consumer-local test imports the practice copy', () => {
        expect(result.localTest).toContain("from '../infra/useKeyrack.prep'");
        expect(result.localTest).toMatchSnapshot('src/.test/useKeyrack.test.ts — after');
      });

      then('the jest prepare imports the practice copy', () => {
        expect(result.prepare).toContain("from './src/infra/useKeyrack.prep'");
        expect(result.prepare).toMatchSnapshot('jest.integration.prepare.ts — after');
      });
    });

    when('[t2] the practice is applied a second time', () => {
      const result = useThen('the second apply succeeds', async () => {
        const before = await repo.read('src/.test/useKeyrack.test.ts');
        await repo.apply();
        return { before, after: await repo.read('src/.test/useKeyrack.test.ts') };
      });

      then('it changes no useKeyrack import', () => {
        expect(result.after).toEqual(result.before);
      });
    });
  });

  given('[case3] a repo with a hand copy at src/utils/', () => {
    const repo = useDemoRepo({ demo: 'demo-repo-hand-copy-at-src-utils' });
    const COMMAND = 'src/contract/commands/setProspectsAsExpired.ts';

    when('[t0b] the plan a crew reads at upgrade is printed', () => {
      const result = useThen('the plan prints', async () => ({
        planLines: await repo.plan(),
      }));

      then('the useKeyrack plan lines match snapshot', () => {
        expect(result.planLines.length).toBeGreaterThan(0);
        expect(result.planLines).toMatchSnapshot('plan lines — before any fix');
      });
    });

    when('[t0] the input (before any fix)', () => {
      then('the hand copy matches snapshot', async () => {
        const handCopy = await repo.read('src/utils/useKeyrack.ts');
        expect(handCopy).toContain("?? 'prep'");
        expect(handCopy).toMatchSnapshot('src/utils/useKeyrack.ts — before');
      });

      then('its bare-call access default matches snapshot', async () => {
        const handCopy = await repo.read('src/utils/useKeyrack.ts');
        expect(getAccessDefaultLines({ contents: handCopy })).toMatchSnapshot(
          'bare-call access default — before',
        );
      });
    });

    when('[t1] the tests-node practice is applied', () => {
      const result = useThen('the apply succeeds', async () => {
        const commandBefore = await repo.read(COMMAND);
        await repo.apply();
        return {
          practiceCopy: await repo.read('src/infra/useKeyrack.prep.ts'),
          template: await fs.readFile(TEMPLATE, 'utf-8'),
          commandBefore,
          commandAfter: await repo.read(COMMAND),
        };
      });

      then('the hand copy is removed and the practice template is added', () => {
        expect(repo.exists('src/utils/useKeyrack.ts')).toEqual(false);
        expect(result.practiceCopy).toEqual(result.template);
      });

      then('the bare call no longer defaults to prep', () => {
        expect(result.practiceCopy).not.toContain("?? 'prep'");
      });

      then('its bare-call access default matches snapshot', () => {
        expect(getAccessDefaultLines({ contents: result.practiceCopy })).toMatchSnapshot(
          'bare-call access default — after',
        );
      });

      then('the command that imported the hand copy imports the practice copy', () => {
        expect(result.commandBefore).toContain('utils/useKeyrack');
        expect(result.commandAfter).toContain('infra/useKeyrack.prep');
        expect(result.commandAfter).not.toContain('utils/useKeyrack');
        expect(result.commandAfter).toMatchSnapshot('setProspectsAsExpired.ts — after');
      });
    });

    when('[t2] the practice is applied a second time', () => {
      const result = useThen('the second apply succeeds', async () => {
        const before = await repo.readAll(['src/infra/useKeyrack.prep.ts', COMMAND]);
        await repo.apply();
        return { before, after: await repo.readAll(['src/infra/useKeyrack.prep.ts', COMMAND]) };
      });

      then('it changes neither the practice copy nor the command', () => {
        expect(result.after).toEqual(result.before);
      });
    });
  });

  given('[case4] a repo with a hand copy at src/infra/', () => {
    const repo = useDemoRepo({ demo: 'demo-repo-hand-copy-at-src-infra' });
    const LOCAL_TEST = 'src/infra/useKeyrack.test.ts';
    const ALIAS_IMPORTER = 'src/contract/commands/setInvoiceIssued.ts';
    const RELATIVE_IMPORTER = 'src/contract/commands/getInvoicesByProvider.ts';
    const IMPORTERS = [LOCAL_TEST, ALIAS_IMPORTER, RELATIVE_IMPORTER];

    when('[t0b] the plan a crew reads at upgrade is printed', () => {
      const result = useThen('the plan prints', async () => ({
        planLines: await repo.plan(),
      }));

      then('the useKeyrack plan lines match snapshot', () => {
        expect(result.planLines.length).toBeGreaterThan(0);
        expect(result.planLines).toMatchSnapshot('plan lines — before any fix');
      });
    });

    when('[t0] the input (before any fix)', () => {
      then('the importers match snapshot', async () => {
        const importers = await repo.readAll(IMPORTERS);
        importers.forEach((importer) => expect(importer).not.toContain('utils/useKeyrack'));
        expect(importers).toMatchSnapshot('importers — before');
        expect(await repo.read('src/infra/useKeyrack.ts')).toMatchSnapshot(
          'src/infra/useKeyrack.ts — before, removed by the apply',
        );
      });
    });

    when('[t1] the tests-node practice is applied', () => {
      const result = useThen('the apply succeeds', async () => {
        await repo.apply();
        const [localTest, aliasImporter, relativeImporter] = await repo.readAll(IMPORTERS);
        return { localTest, aliasImporter, relativeImporter };
      });

      then('the hand copy is removed and the practice copy is added', () => {
        expect(repo.exists('src/infra/useKeyrack.ts')).toEqual(false);
        expect(repo.exists('src/infra/useKeyrack.prep.ts')).toEqual(true);
      });

      then('the local test imports the practice copy by a relative path', () => {
        expect(result.localTest).toContain("from './useKeyrack.prep'");
      });

      then('the alias importer keeps its alias form', () => {
        expect(result.aliasImporter).toContain("from '@src/infra/useKeyrack.prep'");
      });

      then('the relative importer keeps its relative form', () => {
        expect(result.relativeImporter).toContain("from '../../infra/useKeyrack.prep'");
      });

      then('the importers match snapshot', () => {
        const importers = [result.localTest, result.aliasImporter, result.relativeImporter];
        importers.forEach((importer) => expect(importer).toContain('useKeyrack.prep'));
        expect(importers).toMatchSnapshot('importers — after');
      });
    });

    when('[t2] the practice is applied a second time', () => {
      const result = useThen('the second apply succeeds', async () => {
        const before = await repo.readAll(IMPORTERS);
        await repo.apply();
        return { before, after: await repo.readAll(IMPORTERS) };
      });

      then('it changes no importer', () => {
        expect(result.after).toEqual(result.before);
      });
    });
  });

  given('[case5] a repo with both the practice copy at src/.test/ and a hand copy at src/utils/', () => {
    const repo = useDemoRepo({ demo: 'demo-repo-practice-and-hand-copies' });
    const LOCAL_TEST = 'src/.test/useKeyrack.test.ts';
    const COMMAND = 'src/contract/commands/setProspectsAsExpired.ts';

    when('[t0b] the plan a crew reads at upgrade is printed', () => {
      const result = useThen('the plan prints', async () => ({
        planLines: await repo.plan(),
      }));

      then('the useKeyrack plan lines match snapshot', () => {
        expect(result.planLines.length).toBeGreaterThan(0);
        expect(result.planLines).toMatchSnapshot('plan lines — before any fix');
      });
    });

    when('[t0] the input (before any fix)', () => {
      then('the files the apply rewrites, and the file it removes, match snapshot', async () => {
        const [localTest, prepare, command] = await repo.readAll([
          LOCAL_TEST,
          'jest.integration.prepare.ts',
          COMMAND,
        ]);
        expect(localTest).toContain("from './useKeyrack'");
        expect(prepare).toContain("from './src/.test/useKeyrack'");
        expect(command).toContain('utils/useKeyrack');
        expect(localTest).toMatchSnapshot('src/.test/useKeyrack.test.ts — before');
        expect(prepare).toMatchSnapshot('jest.integration.prepare.ts — before');
        expect(await repo.read('src/.test/useKeyrack.ts')).toMatchSnapshot(
          'src/.test/useKeyrack.ts — before, removed by the apply',
        );
      });

      then('the hand copy bare-call access default matches snapshot', async () => {
        const handCopy = await repo.read('src/utils/useKeyrack.ts');
        expect(getAccessDefaultLines({ contents: handCopy })).toMatchSnapshot(
          'bare-call access default — before',
        );
      });
    });

    when('[t1] the tests-node practice is applied', () => {
      const result = useThen('the apply succeeds', async () => {
        const commandBefore = await repo.read(COMMAND);
        await repo.apply();
        return {
          practiceCopy: await repo.read('src/infra/useKeyrack.prep.ts'),
          template: await fs.readFile(TEMPLATE, 'utf-8'),
          localTest: await repo.read(LOCAL_TEST),
          prepare: await repo.read('jest.integration.prepare.ts'),
          commandBefore,
          commandAfter: await repo.read(COMMAND),
        };
      });

      then('the old practice copy is removed', () => {
        expect(repo.exists('src/.test/useKeyrack.ts')).toEqual(false);
      });

      then('the hand copy is removed and the practice template is added', () => {
        expect(repo.exists('src/utils/useKeyrack.ts')).toEqual(false);
        expect(result.practiceCopy).toEqual(result.template);
        expect(result.practiceCopy).not.toContain("?? 'prep'");
      });

      then('the bare-call access default, which moves from prep to test, matches snapshot', () => {
        expect(getAccessDefaultLines({ contents: result.practiceCopy })).toMatchSnapshot(
          'bare-call access default — after',
        );
      });

      then('the local test and the jest prepare import the practice copy', () => {
        expect(result.localTest).toContain("from '../infra/useKeyrack.prep'");
        expect(result.prepare).toContain("from './src/infra/useKeyrack.prep'");
      });

      then('the command that imported the hand copy imports the practice copy', () => {
        expect(result.commandBefore).toContain('utils/useKeyrack');
        expect(result.commandAfter).toContain('infra/useKeyrack.prep');
        expect(result.commandAfter).not.toContain('utils/useKeyrack');
        expect(result.commandAfter).toMatchSnapshot('setProspectsAsExpired.ts — after');
      });

      then('the rewritten files match snapshot', () => {
        expect(result.localTest).toContain("from '../infra/useKeyrack.prep'");
        expect(result.prepare).toContain("from './src/infra/useKeyrack.prep'");
        expect(result.localTest).toMatchSnapshot('src/.test/useKeyrack.test.ts — after');
        expect(result.prepare).toMatchSnapshot('jest.integration.prepare.ts — after');
      });
    });

    when('[t2] the practice is applied a second time', () => {
      const result = useThen('the second apply succeeds', async () => {
        const before = await repo.readAll([LOCAL_TEST, 'src/infra/useKeyrack.prep.ts']);
        await repo.apply();
        return { before, after: await repo.readAll([LOCAL_TEST, 'src/infra/useKeyrack.prep.ts']) };
      });

      then('it changes neither the local test nor the practice copy', () => {
        expect(result.after).toEqual(result.before);
      });
    });
  });
});

/**
 * .what = proves the one import the shipped util makes loads in plain node, not only under jest
 * .why = a schema provision job requires the util with node's own resolver, where jest's module
 *   aliases do not exist; a dependency whose exports lack a node condition fails there at startup
 */
describe('tests-node useKeyrack plain-node load (#734)', () => {
  given('[case6] the keyrack entry the util imports', () => {
    when('[t0] plain node requires it from the repo root', () => {
      const result = useThen('the require succeeds', async () => ({
        sourceKind: execFileSync(
          process.execPath,
          [
            '-e',
            "process.stdout.write(typeof require('rhachet/keyrack').keyrack.source)",
          ],
          { cwd: process.cwd() },
        ).toString('utf-8'),
      }));

      then('it exposes keyrack.source as a function', () => {
        expect(result.sourceKind).toEqual('function');
      });
    });
  });
});
