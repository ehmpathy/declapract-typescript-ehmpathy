import { genOldImportPathsDeclaration } from '../../../../../../utils/genOldImportPathsDeclaration';

// .what = repoints an import of an old src dir at its new dir; the `.tsx` glob calls the same util (#848.1)
export const { check, fix } = genOldImportPathsDeclaration();
