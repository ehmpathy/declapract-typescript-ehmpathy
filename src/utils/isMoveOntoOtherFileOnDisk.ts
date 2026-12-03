import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * .what = whether a dir move would land on a different file already on disk at its new path
 * .why  = declapract writes a moved file over whatever sits at its new path, so a move onto a
 *         file of other contents (`logic/x.ts` beside an extant `domain.operations/x.ts`, or
 *         `data/dao/x.ts` in a repo part-way through its migration) loses that file with no error.
 *         a mover that reads this leaves its file as found, and the plan flags it until a human
 *         merges the two
 * .note = a file of the same contents at the new path is no loss: the move collapses the two
 * .note = with no project root, or no contents to move, there is no disk read to make: false
 */
export const isMoveOntoOtherFileOnDisk = (input: {
  contentsMoved: string | null | undefined;
  relativeFilePathNew: string;
  projectRoot: string | null;
}): boolean => {
  const { projectRoot, contentsMoved } = input;
  if (!projectRoot || contentsMoved === null || contentsMoved === undefined)
    return false;
  const absolutePathNew = path.join(projectRoot, input.relativeFilePathNew);
  if (!existsSync(absolutePathNew)) return false;
  return readFileSync(absolutePathNew, 'utf-8') !== contentsMoved;
};
