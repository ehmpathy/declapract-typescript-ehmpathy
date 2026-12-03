import fs from 'fs/promises';
import path from 'node:path';

import { executeApply } from 'declapract';
import { genTempDir, given, then, useThen, when } from 'test-fns';

// executeApply is slow (full practice evaluation), so grant a generous limit
jest.setTimeout(180_000);

/**
 * .what = end-to-end proof, through the REAL apply, that the `src/**\/*.tsx` twins of four source
 *         fixers reach a `.tsx` file and converge (#848.1)
 * .why  = each twin's unit test calls `check`/`fix` directly; only the pipeline proves the declared
 *         `.tsx` glob matches a consumer file, so the check detects and the fix fires
 *         (rule.require.declapract-integration-tests). the domain twins are proven in
 *         `practices/domain/sources-and-floors`
 * .note = each file is snapshotted before AND after; a second apply must change naught
 */
describe('.tsx twins of the source fixers', () => {
  given('[case1][#848.1] a repo whose .tsx views import old paths and retired packages', () => {
    const tempDir = genTempDir({
      slug: 'declapract-tsx-twin-fixes',
      clone: './src/.test/assets/tsx-twins/repo-with-old-tsx-sources',
      symlink: [
        { at: 'declarations', to: './src/.test/assets/tsx-twins/declarations' },
        { at: 'node_modules', to: 'node_modules' },
      ],
    });

    const TARGETS = [
      { practice: 'directory-structure-src', file: 'src/view/WidgetView.tsx' },
      { practice: 'logs', file: 'src/view/LogView.tsx' },
      { practice: 'logs', file: 'src/view/LeveledLogView.tsx' },
      { practice: 'uuid', file: 'src/view/IdView.tsx' },
    ];
    const readAll = async (): Promise<Record<string, string>> =>
      Object.fromEntries(
        await Promise.all(
          Array.from(TARGETS, async ({ file }) => [
            file,
            await fs.readFile(path.join(tempDir, file), 'utf-8'),
          ]),
        ),
      );
    const applyAll = async () => {
      for (const target of TARGETS)
        await executeApply({
          config: path.join(tempDir, 'declapract.use.yml'),
          practice: target.practice,
          file: target.file,
        });
    };

    when('[t0] the fixes are applied, then applied again', () => {
      const result = useThen('apply twice', async () => {
        const before = await readAll();
        await applyAll();
        const once = await readAll();
        await applyAll();
        const twice = await readAll();
        return { before, once, twice };
      });

      then('old-import-paths repoints the .tsx import to domain.operations', () => {
        const after = result.once['src/view/WidgetView.tsx']!;
        expect(after).toContain("from '../domain.operations/getWidget'");
        expect(after).not.toContain('../logic/');
      });

      then('simple-log-methods swaps the .tsx import to sdk-logs', () => {
        const after = result.once['src/view/LogView.tsx']!;
        expect(after).toContain("from 'sdk-logs'");
        expect(after).not.toContain('simple-log-methods');
      });

      then('leveled-term stamps one review line on the .tsx importer', () => {
        const after = result.once['src/view/LeveledLogView.tsx']!;
        expect(after.match(/@declapract:review:/g)?.length).toEqual(1);
      });

      then('npm-uuidv4 swaps the .tsx import to uuid-fns', () => {
        const after = result.once['src/view/IdView.tsx']!;
        expect(after).toContain("from 'uuid-fns'");
        expect(after).not.toContain('uuidv4');
      });

      then('a second apply changes naught', () => {
        expect(result.twice).toEqual(result.once);
      });

      then('each file matches its before and after snapshot', () => {
        expect(result.before).toMatchSnapshot('before');
        expect(result.once).toMatchSnapshot('after');
      });
    });
  });
});
