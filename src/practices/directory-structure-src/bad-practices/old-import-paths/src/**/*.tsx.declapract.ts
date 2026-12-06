import { genOldImportPathsDeclaration } from '../../../../../../utils/genOldImportPathsDeclaration';

// .what = the `.tsx` glob of the `.ts` fixer: one util, both globs (#848.1)
export const { check, fix } = genOldImportPathsDeclaration();
