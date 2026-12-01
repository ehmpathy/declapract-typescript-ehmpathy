import { genDomainValueObjectNameDeclaration } from '../../../../../../utils/genDomainValueObjectNameDeclaration';

// .what = renames DomainValueObject to DomainLiteral; the `.tsx` glob calls the same util (#848.1)
export const { check, fix } = genDomainValueObjectNameDeclaration();
