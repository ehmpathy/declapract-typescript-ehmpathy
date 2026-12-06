import { genDirMoveDeclaration } from '../../../../../../../utils/genDirMoveDeclaration';

/**
 * .what = moves any /__nonpublished_modules__/ to /_topublish/
 */
export const { check, fix } = genDirMoveDeclaration({
  asPathMoved: ({ relativeFilePath }) =>
    relativeFilePath.replace(/__nonpublished_modules__\//g, '_topublish/'),
  asContentsMoved: null,
});
