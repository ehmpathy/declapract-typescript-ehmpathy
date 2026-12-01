import { genSimpleTypeGuardsImportDeclaration } from '../../../../../../utils/genSimpleTypeGuardsImportDeclaration';

// .what = the `.tsx` glob of the `.ts` fixer: one util, both globs (#848.1)
export const { check, fix } = genSimpleTypeGuardsImportDeclaration();
