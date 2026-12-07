import type { FileCheckFunction, FileFixFunction } from 'declapract';

import { asSourceWithUseKeyrackRepointed } from '../../../../../../utils/asSourceWithUseKeyrackRepointed';
import { isDeferredToDeprecatedDirMove } from '../../../../../../utils/isDeferredToDeprecatedDirMove';
import { isUseKeyrackOutsideSrcInfra } from '../../../../../../utils/isUseKeyrackOutsideSrcInfra';

/**
 * .what = flags a `useKeyrack` copy other than `src/infra/useKeyrack.prep.ts`, and each source file
 *         that imports one
 * .why  = `tests-node` ships `useKeyrack` at `src/infra/useKeyrack.prep.ts`, so jest, the connection
 *         config, and every operator command share one copy, and each fix to it lands once (#734)
 * .note = the practice-owned jest prepares sit at the repo root, outside `src/**`, so this never
 *         reads them; their best-practice rewrites them whole, and one fix targets each file
 */
export const check: FileCheckFunction = (contents, context) => {
  const relativeFilePath = context?.relativeFilePath ?? '';

  // defer a file a peer dir-move relocates this pass; its removal or repoint lands next pass
  if (isDeferredToDeprecatedDirMove({ relativeFilePath }))
    throw new Error('deferred to peer dir-move this pass');

  // a copy outside src/infra/useKeyrack.prep is the bad practice itself
  if (isUseKeyrackOutsideSrcInfra({ path: relativeFilePath })) return; // matches bad practice

  // a file that imports a copy outside src/infra/useKeyrack.prep
  if (!contents) throw new Error('does not match bad practice');
  const repointed = asSourceWithUseKeyrackRepointed({
    contents,
    relativeFilePath,
  });
  if (repointed !== contents) return; // matches bad practice

  throw new Error('does not match bad practice');
};

/**
 * .what = removes a `useKeyrack` copy other than the practice copy, or repoints each import of one
 * .why  = the best-practice adds `src/infra/useKeyrack.prep.ts` in the same apply, so a removed copy is
 *         replaced and every importer names the copy that stays
 */
export const fix: FileFixFunction = (contents, context) => {
  const relativeFilePath = context?.relativeFilePath ?? '';

  // remove the copy; src/infra/useKeyrack.prep.ts, from the best-practice, takes its place
  if (isUseKeyrackOutsideSrcInfra({ path: relativeFilePath }))
    return { contents: null };

  // repoint each import of a removed copy
  if (!contents) return { contents };
  return {
    contents: asSourceWithUseKeyrackRepointed({ contents, relativeFilePath }),
  };
};
