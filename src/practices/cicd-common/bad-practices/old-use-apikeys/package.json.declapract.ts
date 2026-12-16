import type { FileCheckFunction, FileFixFunction } from 'declapract';

import { asPackageJSON } from '../../../../utils/asPackageJSON';

const PRACTICE = 'cicd-common';

/**
 * .what = detects a package.json `test:auth` entry that sources the deleted use.apikeys.sh
 * .why = the old-use-apikeys practice deletes `use.apikeys.sh`; a `CONTAINS` best-practice check
 *   asserts declared keys only and never drops an undeclared one, so `test:auth` survives the
 *   upgrade and points at a file that is gone
 */
export const check: FileCheckFunction = (contents) => {
  if (!contents) throw new Error('fine, does not match bad practice');
  const testAuth = asPackageJSON({ contents }, { practice: PRACTICE })
    .scripts?.['test:auth'];
  if (typeof testAuth === 'string' && testAuth.includes('use.apikeys.sh'))
    return; // matches bad practice
  throw new Error('fine, no test:auth that sources use.apikeys.sh');
};

/**
 * .what = drops the `test:auth` key
 * .why = it sources a file that no longer exists
 */
export const fix: FileFixFunction = (contents) => {
  if (!contents) return {};
  const packageJSON = asPackageJSON({ contents }, { practice: PRACTICE });
  const { 'test:auth': dropped, ...scripts } = packageJSON.scripts ?? {};
  return {
    contents: JSON.stringify({ ...packageJSON, scripts }, null, 2),
  };
};
