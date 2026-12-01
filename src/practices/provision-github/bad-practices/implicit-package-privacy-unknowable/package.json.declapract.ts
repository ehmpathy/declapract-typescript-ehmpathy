import type { FileCheckContext, FileCheckFunction } from 'declapract';

import { asPackageJSON } from '../../../../utils/asPackageJSON';
import { getPackagePrivacySignal } from '../../../../utils/getPackagePrivacySignal';

const PRACTICE = 'provision-github';

/**
 * .what = the message that names the absent key and both choices
 * .why  = a repo with no publish signal (#814, #817) cannot be told public from private by this
 *         practice; a guess of `true` blocks `npm publish` and flips a public repo private. so the
 *         owner must choose, and this names the choices
 */
export const MESSAGE_UNKNOWABLE =
  '✋ ConstraintError: package.json has no explicit boolean "private" key, and no signal tells this repo public from private. ' +
  'set one: "private": false keeps the repo public; "private": true makes it private.';

/**
 * .what = detects a package.json whose `private` is absent or not a boolean, where no signal reads
 * .note = bad-practice semantics: return = detected; throw = not detected (skip)
 * .note = this exports no `fix`, so declapract plans the file as FIX_MANUAL. the peer practice
 *         `implicit-package-privacy` takes the case where a signal reads; the two never both flag
 *         one repo, as each tests the signal and the other negates it
 */
export const check: FileCheckFunction = (contents, context) => {
  if (!contents) throw new Error('no package.json; no privacy to declare');
  const pkg = asPackageJSON({ contents }, { practice: PRACTICE });
  if (typeof pkg.private === 'boolean')
    throw new Error('package.json declares private explicitly');
  if (getPackagePrivacySignal({ pkg }, context as FileCheckContext))
    throw new Error(
      'a signal reads the privacy; the fixable practice takes it',
    );
  // detected: declapract flags the file, and no fix is offered
};
