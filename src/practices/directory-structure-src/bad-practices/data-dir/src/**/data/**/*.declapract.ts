import { FileCheckType, type FileFixFunction } from 'declapract';

import { isMoveOntoOtherFileOnDisk } from '../../../../../../../../utils/isMoveOntoOtherFileOnDisk';

// if files exist in any /data/, this is a bad practice
export const check = FileCheckType.EXISTS;

/**
 * .what = moves any /data/dao/* to /access/daos/*, /data/clients/* to /access/sdks/*, other /data/* to /access/*
 * .note = a move onto a different file already at the new path leaves this file as found, so the
 *         plan flags it until a human merges the two
 */
export const fix: FileFixFunction = (contents, context) => {
  const newPath = context.relativeFilePath
    .replace(/\/data\/dao\//g, '/access/daos/')
    .replace(/\/data\/clients\//g, '/access/sdks/')
    .replace(/\/data\//g, '/access/');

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
