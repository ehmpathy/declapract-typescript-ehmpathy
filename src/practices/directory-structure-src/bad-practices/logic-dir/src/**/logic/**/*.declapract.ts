import { genDirMoveDeclaration } from '../../../../../../../../utils/genDirMoveDeclaration';

/**
 * .what = moves any file from any /logic/ to /domain.operations/
 * .why = ensures all files are moved, not just .ts files — prevents silent data loss for hidden paths
 */
export const { check, fix } = genDirMoveDeclaration({
  asPathMoved: ({ relativeFilePath }) =>
    relativeFilePath.replace(/\/logic\//g, '/domain.operations/'),
  asContentsMoved: null,
});
