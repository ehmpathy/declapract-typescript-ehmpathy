import type { FileCheckContext } from 'declapract';
import { getError, given, then, when } from 'test-fns';

import * as fixable from '../implicit-package-privacy/package.json.declapract';
import * as unknowable from './package.json.declapract';

/**
 * .what = the manual flag for a repo whose privacy no signal tells
 * .why  = [#814][#817] a blind `true` made public packages private. where no signal reads, the owner
 *         must choose, so this practice flags the file and exports no `fix` (declapract plans it as
 *         FIX_MANUAL)
 * .teeth = export a `fix` here, or let a repo with a signal reach it, and the cases redden
 */
const asJson = (pkg: Record<string, unknown>) => `${JSON.stringify(pkg, null, 2)}\n`;
const asContext = (practices: string[]) =>
  ({ projectPractices: practices }) as FileCheckContext;

describe('implicit-package-privacy-unknowable', () => {
  given('[#814][#817] a package with no private key and no signal', () => {
    const contents = asJson({ name: 'pkg-x', version: '1.0.0' });

    then('the check detects it, and the message names the key and both choices', async () => {
      await expect(
        (async () => unknowable.check(contents, asContext(['node'])))(),
      ).resolves.toBeUndefined();
      expect(unknowable.MESSAGE_UNKNOWABLE).toContain('✋ ConstraintError');
      expect(unknowable.MESSAGE_UNKNOWABLE).toContain('"private"');
      expect(unknowable.MESSAGE_UNKNOWABLE).toContain('"private": false keeps the repo public');
      expect(unknowable.MESSAGE_UNKNOWABLE).toContain('"private": true makes it private');
    });

    then('it exports no fix, so declapract plans FIX_MANUAL', () => {
      expect('fix' in unknowable).toBe(false);
    });

    then('the fixable practice does not detect it', async () => {
      const error = await getError(async () => fixable.check(contents, asContext(['node'])));
      expect(error.message).toContain('no signal reads');
    });
  });

  given('[#814][#817] a package with a non-boolean private and no signal', () => {
    then('the check detects it', async () => {
      const contents = asJson({ name: 'pkg-x', private: 'false' });
      await expect(
        (async () => unknowable.check(contents, asContext([])))(),
      ).resolves.toBeUndefined();
    });
  });

  given('[#814][#817] a package with a signal, or an explicit private', () => {
    const cases = [
      { description: 'publishConfig.access public', pkg: { name: 'x', publishConfig: { access: 'public' } }, practices: [] as string[] },
      { description: 'the cicd-package practice', pkg: { name: 'x' }, practices: ['cicd-package'] },
      { description: 'the cicd-service practice', pkg: { name: 'x' }, practices: ['cicd-service'] },
      { description: 'private: false', pkg: { name: 'x', private: false }, practices: [] as string[] },
      { description: 'private: true', pkg: { name: 'x', private: true }, practices: [] as string[] },
    ];
    cases.forEach((thisCase) =>
      when(thisCase.description, () => {
        then('the check skips it', async () => {
          const error = await getError(async () =>
            unknowable.check(asJson(thisCase.pkg), asContext(thisCase.practices)),
          );
          expect(error).toBeDefined();
        });

        then('the two practices never both flag it', async () => {
          const contents = asJson(thisCase.pkg);
          const context = asContext(thisCase.practices);
          const flagged = [unknowable.check, fixable.check].filter((check) => {
            try {
              check(contents, context);
              return true;
            } catch {
              return false;
            }
          });
          expect(flagged.length).toBeLessThanOrEqual(1);
        });
      }),
    );
  });

  given('no package.json', () => {
    then('the check skips it', async () => {
      const error = await getError(async () => unknowable.check(null, asContext([])));
      expect(error.message).toContain('no package.json');
    });
  });
});
