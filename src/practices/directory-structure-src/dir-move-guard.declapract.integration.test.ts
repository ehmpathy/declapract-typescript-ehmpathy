import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

import type { FileFixContext, FileFixFunction } from 'declapract';
import { genTempDir, given, then, when } from 'test-fns';

/**
 * .what = every dir mover under `bad-practices/*-dir/`, read from disk, leaves its file as found
 *         when a different file already sits at its new path
 * .why  = declapract writes a moved file over whatever sits at its new path; a mover declared
 *         with no disk read loses a file with no error. this enumerates the movers, so a new one
 *         that skips the guard turns it red, with no list a human must keep in step
 * .teeth = declare a mover with its own `fix` and no disk read, and its case reddens
 * .note = sits at the practice root, so declapract never reads it as a declaration
 */
const BAD_PRACTICES = join(__dirname, 'bad-practices');

/**
 * .what = the mover declaration files: one `*.declapract.ts` per `*-dir` bad practice whose path
 *         names the old dir it moves
 * .note = the oldest layer's `src/**\/*.ts` import rewrite sits beside its mover; it moves no file
 */
const getAllDirMoverPaths = (): string[] =>
  readdirSync(BAD_PRACTICES, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.endsWith('-dir'))
    .flatMap((entry) =>
      readdirSync(join(BAD_PRACTICES, entry.name), { recursive: true })
        .flatMap((name) => [String(name)])
        .filter((name) => name.endsWith('.declapract.ts') && !name.endsWith('.test.ts'))
        .filter((name) => !name.startsWith('src/**/*.'))
        .flatMap((name) => [join(BAD_PRACTICES, entry.name, name)]),
    );

/**
 * .what = one file path the mover's glob matches: `src/**\/logic/**\/*.declapract.ts` → `src/logic/Wave.ts`
 */
const asSampleRelativeFilePath = (input: { moverPath: string }): string => {
  const practiceDir = relative(BAD_PRACTICES, input.moverPath).split('/')[0]!;
  return relative(join(BAD_PRACTICES, practiceDir), input.moverPath)
    .replace(/\.declapract\.ts$/, '')
    .replaceAll('**/', '')
    .replace(/\*$/, 'Wave.ts');
};

const asFixContext = (input: { relativeFilePath: string; projectRoot: string }): FileFixContext =>
  ({
    relativeFilePath: input.relativeFilePath,
    getProjectRootDirectory: () => input.projectRoot,
  }) as unknown as FileFixContext; // note: a mover's fix reads only these two members of its context

describe('dir movers guard a move onto another file', () => {
  const moverPaths = getAllDirMoverPaths();

  given('[case0] the bad-practices dir of directory-structure-src', () => {
    when('[t0] its movers are listed', () => {
      then('the movers are found, so no case below passes vacuously', () => {
        expect(moverPaths.length).toBeGreaterThanOrEqual(6);
      });
    });
  });

  moverPaths.forEach((moverPath, index) => {
    const name = relative(BAD_PRACTICES, moverPath);
    given(`[case${index + 1}] the mover ${name}`, () => {
      const relativeFilePath = asSampleRelativeFilePath({ moverPath });
      const contents = 'export const fromOldDir = 1;\n';

      when('[t0] its new path is free', () => {
        then('it moves the file', async () => {
          const { fix } = (await import(moverPath)) as { fix: FileFixFunction };
          const projectRoot = genTempDir({ slug: 'dir-move-guard-free' });
          const result = await fix(contents, asFixContext({ relativeFilePath, projectRoot }));
          expect(result.relativeFilePath).toBeDefined();
          expect(result.relativeFilePath).not.toEqual(relativeFilePath);
        });
      });

      when('[t1] a different file already sits at its new path', () => {
        then('it leaves its file as found', async () => {
          const { fix } = (await import(moverPath)) as { fix: FileFixFunction };
          const projectRoot = genTempDir({ slug: 'dir-move-guard-taken' });
          const moved = await fix(contents, asFixContext({ relativeFilePath, projectRoot }));
          const relativeFilePathNew = moved.relativeFilePath!;
          mkdirSync(dirname(join(projectRoot, relativeFilePathNew)), { recursive: true });
          writeFileSync(join(projectRoot, relativeFilePathNew), 'export const other = 1;\n');
          const result = await fix(contents, asFixContext({ relativeFilePath, projectRoot }));
          expect(result.relativeFilePath).toBeUndefined();
          expect(result.contents).toEqual(contents);
        });
      });
    });
  });
});
