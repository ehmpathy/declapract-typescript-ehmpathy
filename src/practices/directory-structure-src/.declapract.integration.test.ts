import fs from 'fs/promises';
import path from 'node:path';

import { executeApply } from 'declapract';
import { given, then, useThen, when } from 'test-fns';

import { getPlanOutputFromDeclapract } from '../../.test/getPlanOutputFromDeclapract';
import { genTempRepoWithDeclarationsOutside } from '../../utils/genTempRepoWithDeclarationsOutside';

// executeApply is slow (full practice evaluation), so grant a generous limit
jest.setTimeout(180_000);

/**
 * .what = end-to-end proof of the domain barrel move and the bare barrel import repoint (#655, #671).
 * .why  = two barrels (`domain/index.ts` → `./objects`, and `domain/objects/index.ts`) both move onto
 *   `domain.objects/index.ts`; the outer one, stripped, held no export and could win the path. and
 *   a bare `'@/src/domain'` / `'../domain'` import matched neither the check nor the fix. only the real
 *   pipeline proves which file lands on the shared path.
 * .note = the outer barrel is applied AFTER the inner one — the order in which it used to win.
 */
describe('directory-structure-src domain barrels and bare barrel imports', () => {
  given('[case1] a repo with two domain barrels and bare barrel imports', () => {
    const tempDir = genTempRepoWithDeclarationsOutside({
      slug: 'declapract-dirs-two-barrels',
      clone: './src/.test/assets/directory-structure-src/demo-repo-with-two-domain-barrels',
      declarations: './src/.test/assets/directory-structure-src/declarations',
      symlink: [{ at: 'node_modules', to: 'node_modules' }],
    });

    const read = (relativePath: string) =>
      fs.readFile(path.join(tempDir, relativePath), 'utf-8');
    const isPresent = (relativePath: string) =>
      fs
        .access(path.join(tempDir, relativePath))
        .then(() => true)
        .catch(() => false);
    const applyOne = (input: { file: string }) =>
      executeApply({
        config: path.join(tempDir, 'declapract.use.yml'),
        practice: 'directory-structure-src',
        file: input.file,
      });

    when('[t0] the input (before any fix)', () => {
      then('the barrels and the importer match snapshot', async () => {
        expect(await read('src/domain/index.ts')).toMatchSnapshot('outer barrel — before');
        expect(await read('src/domain/objects/index.ts')).toMatchSnapshot('inner barrel — before');
        expect(await read('src/domain.operations/getQuote.ts')).toMatchSnapshot('importer — before');
      });
    });

    when('[t1] the moves and the import repoint are applied', () => {
      const after = useThen('apply, outer barrel last', async () => {
        await applyOne({ file: 'src/domain/objects/index.ts' });
        await applyOne({ file: 'src/domain/objects/Quote.ts' });
        await applyOne({ file: 'src/domain/index.ts' });
        await applyOne({ file: 'src/domain.operations/getQuote.ts' });
        return {
          barrel: await read('src/domain.objects/index.ts'),
          importer: await read('src/domain.operations/getQuote.ts'),
          outerPresent: await isPresent('src/domain/index.ts'),
          quotePresent: await isPresent('src/domain.objects/Quote.ts'),
        };
      });

      then('domain.objects/index.ts holds the inner barrel list, never the stripped outer one (#655)', () => {
        expect(after.barrel).toContain("export * from './Quote';");
        expect(after.outerPresent).toBe(false);
        expect(after.quotePresent).toBe(true);
        expect(after.barrel).toMatchSnapshot('domain.objects/index.ts — after');
      });

      then('each bare barrel import is repointed, and a package subpath is left alone (#655, #671)', () => {
        expect(after.importer).toContain("from '@/src/domain.objects';");
        expect(after.importer).toContain("from '../domain.objects';");
        expect(after.importer).toContain("from 'some-pkg/domain';");
        expect(after.importer).toMatchSnapshot('importer — after');
      });
    });

    when('[t2] the importer and the barrel are applied a second time (idempotency)', () => {
      const passes = useThen('a second apply over its own output', async () => {
        const files = ['src/domain.objects/index.ts', 'src/domain.operations/getQuote.ts'];
        const before = await Promise.all(files.map((file) => read(file)));
        await applyOne({ file: files[0]! });
        await applyOne({ file: files[1]! });
        const after = await Promise.all(files.map((file) => read(file)));
        return { before, after };
      });

      then('the second apply is a no-op', () => {
        expect(passes.after).toEqual(passes.before);
      });
    });
  });

  /**
   * .what = an outer barrel of `./objects` plus a `./constants` forward, in either apply order (#848.3, #848.4).
   * .why  = the outer barrel is a pure forwarder, so it must yield the path, with `./constants` carried
   *   into the merged barrel; else the move strips `./objects` and the barrel loses its exports.
   */
  // declapract orders one apply deepest path first (cross-path-sort deepFirst), so a full apply runs the
  // inner barrel before the outer one; both single-file orders are proven too, one apply each
  const orders: { name: string; files: (string | null)[] }[] = [
    { name: 'one full apply, deepest path first', files: [null] },
    {
      name: 'inner barrel first',
      files: [
        'src/domain/objects/index.ts',
        'src/domain/objects/Quote.ts',
        'src/domain/index.ts',
        'src/domain/constants.ts',
      ],
    },
    {
      name: 'outer barrel first',
      files: [
        'src/domain/index.ts',
        'src/domain/constants.ts',
        'src/domain/objects/index.ts',
        'src/domain/objects/Quote.ts',
      ],
    },
  ];
  orders.forEach((order) =>
    given(`[case2] a repo whose outer barrel forwards ./objects and ./constants (${order.name})`, () => {
      const tempDir = genTempRepoWithDeclarationsOutside({
        slug: 'declapract-dirs-forward-barrels',
        clone: './src/.test/assets/directory-structure-src/demo-repo-with-forward-barrels',
        declarations: './src/.test/assets/directory-structure-src/declarations',
        symlink: [{ at: 'node_modules', to: 'node_modules' }],
      });
      const read = (relativePath: string) =>
        fs.readFile(path.join(tempDir, relativePath), 'utf-8');
      const isPresent = (relativePath: string) =>
        fs
          .access(path.join(tempDir, relativePath))
          .then(() => true)
          .catch(() => false);
      const applyOne = (input: { file: string | null }) =>
        executeApply({
          config: path.join(tempDir, 'declapract.use.yml'),
          practice: 'directory-structure-src',
          file: input.file ?? undefined,
        });

      when('[t1] the moves are applied, one apply per file', () => {
        const after = useThen('apply each file', async () => {
          // plan once before the applies, so the clean plan after is proven against a flagged one
          const planBefore = await getPlanOutputFromDeclapract({
            config: path.join(tempDir, 'declapract.use.yml'),
            practice: 'directory-structure-src',
          });
          for (const file of order.files) await applyOne({ file });
          const plan = await getPlanOutputFromDeclapract({
            config: path.join(tempDir, 'declapract.use.yml'),
            practice: 'directory-structure-src',
          });
          return {
            planBefore: planBefore.lines.join('\n'),
            plan: plan.lines.join('\n'),
            barrel: await read('src/domain.objects/index.ts'),
            quote: await read('src/domain.objects/Quote.ts'),
            outerPresent: await isPresent('src/domain/index.ts'),
          };
        });

        then('[#848.3] the merged barrel keeps ./Quote and carries ./constants, and the outer barrel yields', () => {
          expect(after.barrel).toContain("export * from './Quote';");
          expect(after.barrel).toContain("export * from './constants';");
          expect(after.barrel).not.toContain('./objects');
          expect(after.outerPresent).toBe(false);
        });

        then('[#848.3] the plan after that one pass flags naught for this practice', () => {
          expect(after.planBefore).toContain('domain-dir'); // the same read flags the repo before the applies
          expect(after.plan).not.toContain('domain-dir');
          expect(after.plan).not.toMatch(/src\/domain\//);
          expect(after.plan).not.toContain('FIX_AUTOMATIC');
        });

        then('[#848.4] a bare .. import of a direct child lands on the merged barrel', () => {
          expect(after.quote).toContain("from '.';");
        });

        then('[#848.3] a second apply over the output changes naught', async () => {
          const before = await read('src/domain.objects/index.ts');
          await applyOne({ file: 'src/domain.objects/index.ts' });
          expect(await read('src/domain.objects/index.ts')).toEqual(before);
        });
      });
    }),
  );

  /**
   * .what = three barrels deep: the outer, the inner, and a nested `domain/objects/sub/index.ts`
   *         that reaches two dirs up (#848.4)
   * .why  = the fix reads which side of the move the inner barrel is on from the disk, so it is
   *         correct in either apply order (assumption [a001] in the declaration). the nested barrel
   *         moves up one dir with the rest, so its `'../../constants'` must read `'../constants'`
   */
  given('[case3] a repo with three barrels, one nested under domain/objects/sub/', () => {
    const tempDir = genTempRepoWithDeclarationsOutside({
      slug: 'declapract-dirs-nested-barrels',
      clone: './src/.test/assets/directory-structure-src/demo-repo-with-forward-barrels',
      declarations: './src/.test/assets/directory-structure-src/declarations',
      symlink: [{ at: 'node_modules', to: 'node_modules' }],
    });
    const read = (relativePath: string) =>
      fs.readFile(path.join(tempDir, relativePath), 'utf-8');

    when('[t1] one full apply runs over the three barrels', () => {
      const after = useThen('add the nested barrel, then apply', async () => {
        await fs.mkdir(path.join(tempDir, 'src/domain/objects/sub'), { recursive: true });
        await fs.writeFile(
          path.join(tempDir, 'src/domain/objects/sub/index.ts'),
          "export * from './Leaf';\nexport { CURRENCY } from '../../constants';\n",
        );
        await fs.writeFile(
          path.join(tempDir, 'src/domain/objects/sub/Leaf.ts'),
          "import type { Quote } from '../Quote';\n\nexport type Leaf = Quote;\n",
        );
        await fs.appendFile(
          path.join(tempDir, 'src/domain/objects/index.ts'),
          "export * from './sub';\n",
        );
        await executeApply({
          config: path.join(tempDir, 'declapract.use.yml'),
          practice: 'directory-structure-src',
        });
        const plan = await getPlanOutputFromDeclapract({
          config: path.join(tempDir, 'declapract.use.yml'),
          practice: 'directory-structure-src',
        });
        return {
          barrel: await read('src/domain.objects/index.ts'),
          nested: await read('src/domain.objects/sub/index.ts'),
          leaf: await read('src/domain.objects/sub/Leaf.ts'),
          plan: plan.lines.join('\n'),
        };
      });

      then('[#848.4] the nested barrel names the moved constants one dir up', () => {
        expect(after.nested).toContain("export { CURRENCY } from '../constants';");
        expect(after.nested).toContain("export * from './Leaf';");
      });

      then('[#848.4] the nested leaf still names its peer dir as written', () => {
        expect(after.leaf).toContain("from '../Quote'");
      });

      then('[#848.3] the merged barrel forwards ./Quote, ./sub, and ./constants', () => {
        expect(after.barrel).toContain("export * from './Quote';");
        expect(after.barrel).toContain("export * from './sub';");
        expect(after.barrel).toContain("export * from './constants';");
      });

      then('the plan after that one pass flags naught for this practice', () => {
        expect(after.plan).not.toContain('domain-dir');
        expect(after.plan).not.toContain('FIX_AUTOMATIC');
      });
    });
  });

  /**
   * .what = two files whose moves land on one path: `domain/Wave.ts` and `domain/objects/Wave.ts`,
   *         in every apply order
   * .why  = each moves to `domain.objects/Wave.ts`; a move of either would overwrite the other, or
   *         bind the other's importers to the wrong module. both are left as found, whatever the
   *         order, and the plan names them as manual before the first apply
   * .teeth = read only the new path on disk, and the twin that applies first moves: [t1] reddens;
   *          read no twin at all, and the second overwrites the first: [t1] reddens
   */
  const twinOrders: { name: string; files: (string | null)[] }[] = [
    { name: 'one full apply, deepest path first', files: [null] },
    { name: 'outer twin first', files: ['src/domain/Wave.ts', 'src/domain/objects/Wave.ts'] },
    { name: 'inner twin first', files: ['src/domain/objects/Wave.ts', 'src/domain/Wave.ts'] },
  ];
  twinOrders.forEach((order) =>
    given(`[case4] two domain files whose moves land on one path (${order.name})`, () => {
      const tempDir = genTempRepoWithDeclarationsOutside({
        slug: 'declapract-dirs-move-collision',
        clone: './src/.test/assets/directory-structure-src/demo-repo-with-forward-barrels',
        declarations: './src/.test/assets/directory-structure-src/declarations',
        symlink: [{ at: 'node_modules', to: 'node_modules' }],
      });
      const readOrNull = (relativePath: string) =>
        fs.readFile(path.join(tempDir, relativePath), 'utf-8').catch(() => null);

      when('[t1] the twins are applied', () => {
        const after = useThen('add the twins, plan, then apply', async () => {
          await fs.writeFile(
            path.join(tempDir, 'src/domain/Wave.ts'),
            "export const WAVE = 'outer';\n",
          );
          await fs.writeFile(
            path.join(tempDir, 'src/domain/objects/Wave.ts'),
            "export const WAVE = 'inner';\n",
          );
          const planBefore = await getPlanOutputFromDeclapract({
            config: path.join(tempDir, 'declapract.use.yml'),
            practice: 'directory-structure-src',
          });
          for (const file of order.files)
            await executeApply({
              config: path.join(tempDir, 'declapract.use.yml'),
              practice: 'directory-structure-src',
              file: file ?? undefined,
            });
          return {
            planBefore: planBefore.lines.join('\n'),
            moved: await readOrNull('src/domain.objects/Wave.ts'),
            outer: await readOrNull('src/domain/Wave.ts'),
            inner: await readOrNull('src/domain/objects/Wave.ts'),
          };
        });

        then('both twins are left as found, and the shared path stays empty', () => {
          expect(after.outer).toEqual("export const WAVE = 'outer';\n");
          expect(after.inner).toEqual("export const WAVE = 'inner';\n");
          expect(after.moved).toBeNull();
        });

        then('the plan before the first apply names each twin as manual', () => {
          const twinLines = after.planBefore
            .split('\n')
            .filter((line) => line.includes('Wave.ts'));
          expect(twinLines.map((line) => line.trim()).sort()).toEqual([
            '* [FIX_MANUAL] src/domain/Wave.ts',
            '* [FIX_MANUAL] src/domain/objects/Wave.ts',
          ]);
        });
      });
    }),
  );

  /**
   * .what = an outer barrel with an export of its own beside its forwards, in every apply order
   * .why  = it is no pure forwarder, so it moves as a plain file onto `domain.objects/index.ts`, the
   *         path the inner barrel moves to. the inner barrel merges by forwards alone, so a merge
   *         over the landed outer would drop its own export with no error, in one order only
   * .teeth = exempt the inner barrel from the collision guard whatever landed, and the outer-first
   *          order loses `DOMAIN_VERSION`: [t1] reddens
   */
  orders.forEach((order) =>
    given(`[case5] an outer barrel with an export of its own (${order.name})`, () => {
      const tempDir = genTempRepoWithDeclarationsOutside({
        slug: 'declapract-dirs-outer-barrel-own-export',
        clone: './src/.test/assets/directory-structure-src/demo-repo-with-forward-barrels',
        declarations: './src/.test/assets/directory-structure-src/declarations',
        symlink: [{ at: 'node_modules', to: 'node_modules' }],
      });
      const readOrNull = (relativePath: string) =>
        fs.readFile(path.join(tempDir, relativePath), 'utf-8').catch(() => null);

      when('[t1] the moves are applied, one apply per file', () => {
        const after = useThen('add the own export, then apply each file', async () => {
          await fs.appendFile(
            path.join(tempDir, 'src/domain/index.ts'),
            'export const DOMAIN_VERSION = 1;\n',
          );
          for (const file of order.files)
            await executeApply({
              config: path.join(tempDir, 'declapract.use.yml'),
              practice: 'directory-structure-src',
              file: file ?? undefined,
            });
          const plan = await getPlanOutputFromDeclapract({
            config: path.join(tempDir, 'declapract.use.yml'),
            practice: 'directory-structure-src',
          });
          const barrels = [
            await readOrNull('src/domain/index.ts'),
            await readOrNull('src/domain/objects/index.ts'),
            await readOrNull('src/domain.objects/index.ts'),
          ];
          return { barrels: barrels.join('\n'), plan: plan.lines.join('\n') };
        });

        then('the own export survives: no barrel line is lost', () => {
          expect(after.barrels).toContain('export const DOMAIN_VERSION = 1;');
          expect(after.barrels).toContain("export * from './Quote';");
        });

        then('the barrel left as found is flagged, so a human merges the two', () => {
          expect(after.plan).toContain('domain-dir');
        });
      });
    }),
  );

  /**
   * .what = old dirs nested below `src/` (`src/payments/logic/`, `src/utils/data/`) and the importers
   *         of their files, under one full apply
   * .why  = the dir movers move an old dir at any depth, so the importer rewrite must follow each
   *         move segment for segment; an importer that stays behind names a file the apply removed
   * .teeth = repoint only an old dir that is a direct child of `src/`, and each importer names a path
   *          absent after the apply: [t1] reddens
   */
  given('[case6] old dirs nested below src, with importers outside them', () => {
    const tempDir = genTempRepoWithDeclarationsOutside({
      slug: 'declapract-dirs-nested-old-dirs',
      clone: './src/.test/assets/directory-structure-src/demo-repo-with-forward-barrels',
      declarations: './src/.test/assets/directory-structure-src/declarations',
      symlink: [{ at: 'node_modules', to: 'node_modules' }],
    });
    const read = (relativePath: string) =>
      fs.readFile(path.join(tempDir, relativePath), 'utf-8');
    const write = async (relativePath: string, contents: string) => {
      await fs.mkdir(path.dirname(path.join(tempDir, relativePath)), { recursive: true });
      await fs.writeFile(path.join(tempDir, relativePath), contents);
    };
    const isPresent = (relativePath: string) =>
      fs
        .access(path.join(tempDir, relativePath))
        .then(() => true)
        .catch(() => false);

    when('[t1] one full apply runs', () => {
      const after = useThen('add the nested dirs and their importers, then apply', async () => {
        await write('src/payments/logic/charge.ts', 'export const charge = 1;\n');
        await write('src/utils/data/parse.ts', 'export const parse = 1;\n');
        await write(
          'src/domain.operations/getCharge.ts',
          [
            "import { charge } from '../payments/logic/charge';",
            "import { parse } from '@/src/utils/data/parse';",
            '',
            'export const getCharge = () => charge + parse;',
            '',
          ].join('\n'),
        );
        await executeApply({
          config: path.join(tempDir, 'declapract.use.yml'),
          practice: 'directory-structure-src',
        });
        return {
          importer: await read('src/domain.operations/getCharge.ts'),
          chargePresent: await isPresent('src/payments/domain.operations/charge.ts'),
          parsePresent: await isPresent('src/utils/access/parse.ts'),
        };
      });

      then('each nested file moves with its mover', () => {
        expect(after.chargePresent).toBe(true);
        expect(after.parsePresent).toBe(true);
      });

      then('each importer names the path its file moved to', () => {
        expect(after.importer).toContain("from '../payments/domain.operations/charge';");
        expect(after.importer).toContain("from '@/src/utils/access/parse';");
      });
    });
  });

  /**
   * .what = moves of the logic, services, data, and oldest-layer dirs onto a path another file
   *         takes: one already at the new path, or a peer from another old dir that moves there too
   * .why  = declapract writes a moved file over whatever sits at its new path; each mover leaves
   *         its file as found when the new path has a different file, so no file is lost and the
   *         plan flags what stays for a human to merge
   * .teeth = drop the disk read from the movers, and a moved file overwrites its peer: [t1] reddens
   */
  given('[case7] old-dir moves onto a path another file takes', () => {
    const tempDir = genTempRepoWithDeclarationsOutside({
      slug: 'declapract-dirs-move-onto-other',
      clone: './src/.test/assets/directory-structure-src/demo-repo-with-forward-barrels',
      declarations: './src/.test/assets/directory-structure-src/declarations',
      symlink: [{ at: 'node_modules', to: 'node_modules' }],
    });
    const write = async (relativePath: string, contents: string) => {
      await fs.mkdir(path.dirname(path.join(tempDir, relativePath)), { recursive: true });
      await fs.writeFile(path.join(tempDir, relativePath), contents);
    };
    const filesPlaced: { relativePath: string; contents: string }[] = [
      { relativePath: 'src/logic/x.ts', contents: 'export const fromLogicX = 1;\n' },
      { relativePath: 'src/domain.operations/x.ts', contents: 'export const fromOperationsX = 1;\n' },
      { relativePath: 'src/logic/y.ts', contents: 'export const fromLogicY = 1;\n' },
      { relativePath: 'src/services/y.ts', contents: 'export const fromServicesY = 1;\n' },
      { relativePath: 'src/data/dao/z.ts', contents: 'export const fromDataZ = 1;\n' },
      { relativePath: 'src/access/daos/z.ts', contents: 'export const fromDaosZ = 1;\n' },
      { relativePath: 'src/model/Wave.ts', contents: 'export const fromModelWave = 1;\n' },
      { relativePath: 'src/domain/Wave.ts', contents: 'export const fromDomainWave = 1;\n' },
    ];

    when('[t1] one full apply runs', () => {
      const after = useThen('place the files, then apply', async () => {
        for (const file of filesPlaced) await write(file.relativePath, file.contents);
        await executeApply({
          config: path.join(tempDir, 'declapract.use.yml'),
          practice: 'directory-structure-src',
        });
        const plan = await getPlanOutputFromDeclapract({
          config: path.join(tempDir, 'declapract.use.yml'),
          practice: 'directory-structure-src',
        });
        const filesAfter = await fs.readdir(path.join(tempDir, 'src'), {
          recursive: true,
          withFileTypes: true,
        });
        const contentsAfter = await Promise.all(
          filesAfter
            .filter((entry) => entry.isFile())
            .map((entry) => fs.readFile(path.join(entry.parentPath, entry.name), 'utf-8')),
        );
        return { contentsAfter: contentsAfter.join('\n'), plan: plan.lines.join('\n') };
      });

      then('no file placed is lost: each one survives, at its old path or its new one', () => {
        for (const file of filesPlaced) expect(after.contentsAfter).toContain(file.contents.trim());
      });

      then('the plan flags each file left as found, so a human merges the pair', () => {
        expect(after.plan).toContain('src/logic/x.ts');
        expect(after.plan).toContain('src/data/dao/z.ts');
      });
    });
  });
});
