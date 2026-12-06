import { readFileSync } from 'node:fs';
import { join } from 'node:path';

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

    when('[t0] the checks read it', () => {
      then('the check detects it', async () => {
        await expect(
          (async () => unknowable.check(contents, asContext(['node'])))(),
        ).resolves.toBeUndefined();
      });

      then('the fixable practice does not detect it', async () => {
        const error = await getError(async () => fixable.check(contents, asContext(['node'])));
        expect(error.message).toContain('no signal reads');
      });
    });

    when('[t1] the plan flags it', () => {
      then('the readme an adopter reads beside the [FIX_MANUAL] flag names the key and both choices', () => {
        // declapract carries no message from a check that detects; the readme is the remedy the human reads
        const readme = readFileSync(join(__dirname, '.declapract.readme.md'), 'utf-8');
        expect(readme).toContain('"private": false` keeps the repo public');
        expect(readme).toContain('"private": true` makes the repo private');
        expect(readme).toMatchSnapshot();
      });

      then('it exports no fix, so declapract plans FIX_MANUAL', () => {
        expect('fix' in unknowable).toBe(false);
      });
    });
  });

  given('[#814][#817] a package with a non-boolean private and no signal', () => {
    when('[t0] the check reads it', () => {
      then('the check detects it', async () => {
        const contents = asJson({ name: 'pkg-x', private: 'false' });
        await expect(
          (async () => unknowable.check(contents, asContext([])))(),
        ).resolves.toBeUndefined();
      });
    });
  });

  given('[#814][#817] a package with a public sign and no private key', () => {
    // a public sign is never an opt-in (rule.forbid.fail-open-publicity): the owner writes `false` by hand
    const cases = [
      { description: 'publishConfig.access public', pkg: { name: 'x', publishConfig: { access: 'public' } }, practices: [] as string[] },
      { description: 'the cicd-package practice', pkg: { name: 'x' }, practices: ['cicd-package'] },
      { description: 'cicd-service, with publishConfig.access public', pkg: { name: 'x', publishConfig: { access: 'public' } }, practices: ['cicd-service'] },
    ];
    cases.forEach((thisCase) =>
      when(thisCase.description, () => {
        then('the check detects it, for a manual choice', async () => {
          await expect(
            (async () => unknowable.check(asJson(thisCase.pkg), asContext(thisCase.practices)))(),
          ).resolves.toBeUndefined();
        });

        then('the fixable practice does not detect it', async () => {
          const error = await getError(async () =>
            fixable.check(asJson(thisCase.pkg), asContext(thisCase.practices)),
          );
          expect(error.message).toContain('no signal reads');
        });
      }),
    );
  });

  given('[#814][#817] a package with a service signal, or an explicit private', () => {
    const cases = [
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
    when('[t0] the check reads it', () => {
      then('the check skips it', async () => {
        const error = await getError(async () => unknowable.check(null, asContext([])));
        expect(error.message).toContain('no package.json');
      });
    });
  });
});
