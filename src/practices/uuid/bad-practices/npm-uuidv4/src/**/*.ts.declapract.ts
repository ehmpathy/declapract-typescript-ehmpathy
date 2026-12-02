import { genUuidv4ImportDeclaration } from '../../../../../../utils/genUuidv4ImportDeclaration';

// .what = moves a `uuidv4` import onto `uuid-fns`; the `.tsx` glob calls the same util (#848.1)
export const { check, fix } = genUuidv4ImportDeclaration();
