import { genLeveledLogMethodsImportDeclaration } from '../../../../../../utils/genLeveledLogMethodsImportDeclaration';

// .what = marks each import of simple-leveled-log-methods for review; the `.tsx` glob calls the same util (#848.1)
export const { check, fix } = genLeveledLogMethodsImportDeclaration();
