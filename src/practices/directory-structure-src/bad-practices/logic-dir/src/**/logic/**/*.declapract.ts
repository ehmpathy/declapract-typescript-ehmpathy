import { FileCheckType, type FileFixFunction } from 'declapract';

import { isMoveOntoOtherFileOnDisk } from '../../../../../../../../utils/isMoveOntoOtherFileOnDisk';

export const check = FileCheckType.EXISTS;

/**
 * .what = moves any file from any /logic/ to /domain.operations/
 * .why = ensures all files are moved, not just .ts files — prevents silent data loss for hidden paths
 * .note = a move onto a different file already at the new path leaves this file as found, so the
 *         plan flags it until a human merges the two
 */
export const fix: FileFixFunction = (contents, context) => {
  const newPath = context.relativeFilePath.replace(
    /\/logic\//g,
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
