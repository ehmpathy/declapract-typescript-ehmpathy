import { FileCheckType, type FileFixFunction } from 'declapract';

import { isMoveOntoOtherFileOnDisk } from '../../../../../../../../utils/isMoveOntoOtherFileOnDisk';

export const check = FileCheckType.EXISTS; // if we see that files with this path exist, its bad practice

/**
 * .what = moves any /model/domainObjects/* and /model/* to /domain.objects/*
 * .note = a move onto a different file already at the new path leaves this file as found, so the
 *         plan flags it until a human merges the two
 */
export const fix: FileFixFunction = (contents, context) => {
  const contentsMoved =
    contents?.replace(
      "export * from './domainObjects';", // if it has this, we want to replace it
      "export * from './';",
    ) ?? null;
  const newPath = context.relativeFilePath
    .replace(/\/model\/domainObjects\//g, '/domain.objects/')
    .replace(/\/model\//g, '/domain.objects/');

  // a move onto a different file already there would overwrite it: leave this one as found
  const isCollision = isMoveOntoOtherFileOnDisk({
    contentsMoved,
    relativeFilePathNew: newPath,
    projectRoot: context.getProjectRootDirectory?.() ?? null,
  });
  if (isCollision) return { contents: contents ?? null };

  return {
    contents: contentsMoved,
    relativeFilePath: newPath,
  };
};
