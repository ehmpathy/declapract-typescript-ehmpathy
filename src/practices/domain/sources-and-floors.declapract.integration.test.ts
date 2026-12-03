import fs from 'fs/promises';
import path from 'node:path';

import { executeApply } from 'declapract';
import { genTempDir, given, then, useThen, when } from 'test-fns';

import { getPlanOutputFromDeclapract } from '../../.test/getPlanOutputFromDeclapract';

// executeApply is slow (full practice evaluation), so grant a generous limit
jest.setTimeout(180_000);

/**
 * .what = end-to-end proof, through the REAL apply, of the domain practice's package.json floors
 *         (#825) and its two source codemods (#848.2, #848.7), on `.ts` and `.tsx` (#848.1)
 * .why  = the unit tests call each `check`/`fix` directly; only the pipeline proves the declared
 *         globs reach the files, the bad-practice checks detect so the fixes fire, and one apply
 *         converges (rule.require.declapract-integration-tests)
 * .note = each file is snapshotted before AND after; a second apply must change naught
 */
describe('domain practice — floors and source codemods', () => {
  given('[case1][#825][#848] a repo below the floors, with a type-fns devDep twin and old sources', () => {
    const tempDir = genTempDir({
      slug: 'declapract-domain-sources-and-floors',
      clone: './src/.test/assets/domain-contract/repo-with-old-domain-sources',
      symlink: [
        { at: 'declarations', to: './src/.test/assets/domain-contract/declarations' },
        { at: 'node_modules', to: 'node_modules' },
      ],
    });

    const FILES = [
      'package.json',
      'src/domain.objects/Price.ts',
      'src/domain.operations/isPriceSet.ts',
      'src/domain.operations/isPriceNumber.ts',
      'src/view/PriceTag.tsx',
    ];
    const readAll = async (): Promise<Record<string, string>> =>
      Object.fromEntries(
        await Promise.all(
          Array.from(FILES, async (file) => [
            file,
            await fs.readFile(path.join(tempDir, file), 'utf-8'),
          ]),
        ),
      );
    const applyAll = async () => {
      for (const file of FILES)
        await executeApply({
          config: path.join(tempDir, 'declapract.use.yml'),
          practice: 'domain',
          file,
        });
    };

    when('[t0] the domain fixes are applied, then applied again', () => {
      const result = useThen('apply twice', async () => {
        const before = await readAll();
        await applyAll();
        const once = await readAll();
        await applyAll();
        const twice = await readAll();
        return { before, once, twice };
      });

      then('[#825] package.json raises the floors, carries the type-fns twin to dependencies, and drops it from devDependencies', () => {
        const pkg = JSON.parse(result.once['package.json']!);
        expect(pkg.dependencies['domain-objects']).toEqual('0.34.0');
        expect(pkg.dependencies['type-fns']).toEqual('1.21.4');
        expect(pkg.dependencies['simple-type-guards']).toBeUndefined();
        expect(pkg.devDependencies).toEqual({ jest: '29.7.0' });
        expect(result.before['package.json']).toMatchSnapshot('package.json — before');
        expect(result.once['package.json']).toMatchSnapshot('package.json — after');
      });

      then('[#848.7] DomainValueObject is renamed to DomainLiteral in a .ts and a .tsx', () => {
        expect(result.once['src/domain.objects/Price.ts']).toContain(
          'class Price extends DomainLiteral<Price>',
        );
        expect(result.once['src/view/PriceTag.tsx']).toContain(
          'class PriceTag extends DomainLiteral<PriceTag>',
        );
        expect(result.once['src/domain.objects/Price.ts']).not.toContain('DomainValueObject');
        expect(result.once['src/domain.objects/Price.ts']).toMatchSnapshot('Price.ts — after');
      });

      then('[#848.2] simple-type-guards imports move to type-fns in a .ts and a .tsx', () => {
        expect(result.once['src/domain.operations/isPriceSet.ts']).toContain(
          "import { isPresent } from 'type-fns';",
        );
        expect(result.once['src/view/PriceTag.tsx']).toContain(
          "import { isPresent } from 'type-fns';",
        );
        expect(result.once['src/view/PriceTag.tsx']).not.toContain('simple-type-guards');
        expect(result.before['src/view/PriceTag.tsx']).toMatchSnapshot('PriceTag.tsx — before');
        expect(result.once['src/view/PriceTag.tsx']).toMatchSnapshot('PriceTag.tsx — after');
      });

      then('[#848.2] an import with no type-fns twin is left as found', () => {
        expect(result.once['src/domain.operations/isPriceNumber.ts']).toEqual(
          result.before['src/domain.operations/isPriceNumber.ts'],
        );
      });

      then('the second apply is a no-op', () => {
        expect(result.twice).toEqual(result.once);
      });
    });

    when('[t1] the plan runs after the apply', () => {
      const plan = useThen('plan', async () =>
        getPlanOutputFromDeclapract({
          config: path.join(tempDir, 'declapract.use.yml'),
          practice: 'domain',
        }),
      );

      then('[#848.2] the file with no twin is flagged for a manual fix, and the moved files are not', () => {
        const flags = plan.lines
          .filter((line) => /^\s*\* \[FIX_(AUTOMATIC|MANUAL)\] src\//.test(line))
          .map((line) => line.trim());
        expect(flags).toContain(
          '* [FIX_MANUAL] src/domain.operations/isPriceNumber.ts',
        );
        expect(flags.join('\n')).not.toContain('isPriceSet.ts');
        expect(flags.join('\n')).not.toContain('PriceTag.tsx');
        expect(flags.join('\n')).not.toContain('Price.ts');
      });

      then('[#848.2] the plan an adopter reads for that file matches snapshot', () => {
        const planText = plan.lines
          .filter((line) => !/^\s*$/.test(line))
          .join('\n')
          .replaceAll(tempDir, '<repo>')
          .replace(/^\s*> took [\d.]+ seconds\n/gm, ''); // declapract prints an eval time past a floor; it varies per run
        expect(planText).toContain('practice:domain.bad-practice.simple-type-guards');
        expect(planText).toMatchSnapshot('plan');
      });
    });
  });
});
