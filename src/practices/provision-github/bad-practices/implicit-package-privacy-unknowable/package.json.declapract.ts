import type { FileCheckFunction } from 'declapract';

import { asPackageJSON } from '../../../../utils/asPackageJSON';
import { getOnePackagePrivacySignal } from '../../../../utils/getOnePackagePrivacySignal';

const PRACTICE = 'provision-github';

/**
 * .what = detects a package.json whose `private` is absent or not a boolean, where the practice may
 *         not write it: no service signal, or a public sign
 * .why  = a guess of `true` blocks `npm publish` and flips a public repo private (#814, #817); a write
 *         of `false` opens a repo on an inference (rule.forbid.fail-open-publicity). so the owner
 *         must choose: the plan reads `[FIX_MANUAL]`, and `.declapract.readme.md` names both
 *         choices, since declapract carries no message from a check that detects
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
  if (getOnePackagePrivacySignal({ pkg }, context))
    throw new Error(
      'a signal reads the privacy; the fixable practice takes it',
    );
  // detected: declapract flags the file, and no fix is offered
};
