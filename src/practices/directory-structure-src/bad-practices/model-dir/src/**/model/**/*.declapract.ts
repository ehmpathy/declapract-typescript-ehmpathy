import { genDirMoveDeclaration } from '../../../../../../../../utils/genDirMoveDeclaration';

/**
 * .what = moves any /model/domainObjects/* and /model/* to /domain.objects/*
 * .note = the oldest barrel forwards `./domainObjects`, a dir the move flattens, so that forward
 *         becomes `./`
 */
export const { check, fix } = genDirMoveDeclaration({
  asPathMoved: ({ relativeFilePath }) =>
    relativeFilePath
      .replace(/\/model\/domainObjects\//g, '/domain.objects/')
      .replace(/\/model\//g, '/domain.objects/'),
  asContentsMoved: ({ contents }) =>
    contents.replace("export * from './domainObjects';", "export * from './';"),
});
