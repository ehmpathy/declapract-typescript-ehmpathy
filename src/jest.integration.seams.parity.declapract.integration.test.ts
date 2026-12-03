import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { given, then } from 'test-fns';

/**
 * .what = clamps that the two repo seams load alike in tests-node and tests-expo: the excludes seam
 *         in each integration config, and the repo-prepare seam in each integration prepare file
 * .why  = each loader is copied into two shipped templates; a fix to one copy (a shape check, a
 *         hint) left out of its twin would let one practice drop or misread a repo's seam file
 * .teeth = edit one copy's loader block alone and its case reddens
 * .note = it sits in `src/`, never at the root of `src/practices/`: declapract reads each entry
 *         there as a practice, so a file there breaks every plan
 */
const PRACTICES = join(__dirname, 'practices');

/**
 * .what = the lines of a template from the first line that names `marker` to the first line after
 *         it that names `until`, both included, each trimmed of its indent
 */
const getAllLoaderLines = (input: {
  file: string;
  marker: string;
  until: string;
}): string[] => {
  const lines = readFileSync(join(PRACTICES, input.file), 'utf-8').split('\n');
  const start = lines.findIndex((line) => line.includes(input.marker));
  const end = lines.findIndex(
    (line, at) => at > start && line.includes(input.until),
  );
  if (start < 0 || end < 0)
    throw new Error(`loader block absent from ${input.file}: ${input.marker}`);
  return Array.from(lines.slice(start, end + 1), (line) => line.trim());
};

const SEAMS = [
  {
    seam: 'the excludes seam, in jest.integration.config.ts',
    file: 'jest.integration.config.ts',
    marker: 'const excludesPath =',
    until: 'const excludes: string[] = excludesFound;',
  },
  {
    seam: 'the repo-prepare seam, in jest.integration.prepare.ts',
    file: 'jest.integration.prepare.ts',
    marker: 'const repoPreparePath =',
    until: 'await repoPrepare(globalConfig);',
  },
];

describe('jest integration seam loaders, tests-node vs tests-expo', () => {
  SEAMS.forEach((thisSeam) =>
    given(`[case] ${thisSeam.seam}`, () => {
      then('the two loader blocks are equal', () => {
        const node = getAllLoaderLines({
          ...thisSeam,
          file: `tests-node/best-practice/${thisSeam.file}`,
        });
        const expo = getAllLoaderLines({
          ...thisSeam,
          file: `tests-expo/best-practice/${thisSeam.file}`,
        });
        expect(node.length).toBeGreaterThan(3);
        expect(expo).toEqual(node);
      });
    }),
  );
});
