import { FileCheckType, type FileFixFunction } from 'declapract';

import { isMoveOntoOtherFileOnDisk } from '../../../../../../../utils/isMoveOntoOtherFileOnDisk';

// if files exist in __nonpublished_modules__/, this is a bad practice
export const check = FileCheckType.EXISTS;

/**
 * .what = moves any /__nonpublished_modules__/ to /_topublish/
 * .note = a move onto a different file already at the new path leaves this file as found, so the
 *         plan flags it until a human merges the two
 */
export const fix: FileFixFunction = (contents, context) => {
  const newPath = context.relativeFilePath.replace(
    /__nonpublished_modules__\//g,
    '_topublish/',
  );

  // a move onto a different file already there would overwrite it: leave this one as found
  const isCollision = isMoveOntoOtherFileOnDisk({
    contentsMoved: contents,
    relativeFilePathNew: newPath,
    projectRoot: context.getProjectRootDirectory?.() ?? null,
  });
  if (isCollision) return { contents: contents ?? null };

  return {
    contents: contents ?? null,
    relativeFilePath: newPath,
  };
};
