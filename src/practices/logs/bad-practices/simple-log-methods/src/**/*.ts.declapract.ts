import { genSimpleLogMethodsImportDeclaration } from '../../../../../../utils/genSimpleLogMethodsImportDeclaration';

// .what = migrates simple-log-methods to sdk-logs; the `.tsx` glob calls the same util (#848.1)
export const { check, fix } = genSimpleLogMethodsImportDeclaration();
