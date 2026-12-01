import { genUuidv4ImportDeclaration } from '../../../../../../utils/genUuidv4ImportDeclaration';

// .what = the `.tsx` glob of the `.ts` fixer: one util, both globs (#848.1)
export const { check, fix } = genUuidv4ImportDeclaration();
