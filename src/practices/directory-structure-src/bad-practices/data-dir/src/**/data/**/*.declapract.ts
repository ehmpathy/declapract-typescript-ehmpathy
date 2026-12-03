import { genDirMoveDeclaration } from '../../../../../../../../utils/genDirMoveDeclaration';

/**
 * .what = moves any /data/dao/* to /access/daos/*, /data/clients/* to /access/sdks/*, other /data/* to /access/*
 */
export const { check, fix } = genDirMoveDeclaration({
  asPathMoved: ({ relativeFilePath }) =>
    relativeFilePath
      .replace(/\/data\/dao\//g, '/access/daos/')
      .replace(/\/data\/clients\//g, '/access/sdks/')
      .replace(/\/data\//g, '/access/'),
  asContentsMoved: null,
});
