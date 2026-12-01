import { genDomainValueObjectNameDeclaration } from '../../../../../../utils/genDomainValueObjectNameDeclaration';

// .what = the `.tsx` glob of the `.ts` fixer: one util, both globs (#848.1)
export const { check, fix } = genDomainValueObjectNameDeclaration();
