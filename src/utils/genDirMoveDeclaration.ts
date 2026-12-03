import {
  FileCheckType,
  type FileFixFunction,
} from 'declapract';

import { isMoveOntoOtherFileOnDisk } from './isMoveOntoOtherFileOnDisk';

/**
 * .what = the check and fix of a dir mover: flag each file under an old dir, and move it to its
 *         new path unless a different file already sits there
 * .why  = declapract writes a moved file over whatever sits at its new path, so a mover with no
 *         disk read loses a file with no error. every mover is declared through this one factory,
 *         so none can be declared without the guard
 * .note = a move onto a different file leaves this file as found; the plan flags it until a human
 *         merges the two
 * .note = `asContentsMoved` rewrites the moved file's own contents where the move needs it (the
 *         oldest layer drops its `./domainObjects` forward); null moves the contents as found
 */
export const genDirMoveDeclaration = (input: {
  asPathMoved: (input: { relativeFilePath: string }) => string;
  asContentsMoved: ((input: { contents: string }) => string) | null;
}): { check: FileCheckType; fix: FileFixFunction } => {
  const fix: FileFixFunction = (contents, context) => {
    const contentsMoved =
      contents === null || contents === undefined
        ? null
        : (input.asContentsMoved?.({ contents }) ?? contents);
    const relativeFilePathNew = input.asPathMoved({
      relativeFilePath: context.relativeFilePath,
    });

    // a move onto a different file already there would overwrite it: leave this one as found
    const isCollision = isMoveOntoOtherFileOnDisk({
      contentsMoved,
      relativeFilePathNew,
      projectRoot: context.getProjectRootDirectory?.() ?? null,
    });
    if (isCollision) return { contents: contents ?? null };

    return { contents: contentsMoved, relativeFilePath: relativeFilePathNew };
  };
  return { check: FileCheckType.EXISTS, fix };
};
