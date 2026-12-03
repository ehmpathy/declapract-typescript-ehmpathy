import { genDirMoveDeclaration } from '../../../../../../../../utils/genDirMoveDeclaration';

/**
 * .what = moves any /services/* to /domain.operations/* (services = business logic)
 */
export const { check, fix } = genDirMoveDeclaration({
  asPathMoved: ({ relativeFilePath }) =>
    relativeFilePath.replace(/\/services\//g, '/domain.operations/'),
  asContentsMoved: null,
});
