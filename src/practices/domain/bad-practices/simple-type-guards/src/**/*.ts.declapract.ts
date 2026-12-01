import { genSimpleTypeGuardsImportDeclaration } from '../../../../../../utils/genSimpleTypeGuardsImportDeclaration';

// .what = moves a simple-type-guards import onto type-fns; the `.tsx` glob calls the same util (#848.1)
export const { check, fix } = genSimpleTypeGuardsImportDeclaration();
