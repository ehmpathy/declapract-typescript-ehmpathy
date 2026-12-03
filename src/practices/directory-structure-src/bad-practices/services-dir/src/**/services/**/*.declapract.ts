import { FileCheckType, type FileFixFunction } from 'declapract';

import { isMoveOntoOtherFileOnDisk } from '../../../../../../../../utils/isMoveOntoOtherFileOnDisk';

export const check = FileCheckType.EXISTS; // if a file exists with this path pattern, then it's bad practice

/**
 * .what = moves any /services/* to /domain.operations/* (services = business logic)
 * .note = a move onto a different file already at the new path leaves this file as found, so the
 *         plan flags it until a human merges the two
 */
export const fix: FileFixFunction = (contents, context) => {
  const newPath = context.relativeFilePath.replace(
    /\/services\//g,
    '/domain.operations/',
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
