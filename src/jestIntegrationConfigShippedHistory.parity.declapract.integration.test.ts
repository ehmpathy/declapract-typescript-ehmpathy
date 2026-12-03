import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { given, then } from 'test-fns';

import { getAllForeignConfigKeys } from './utils/getAllForeignConfigKeys';
import { getAllForeignIgnorePatterns } from './utils/getAllForeignIgnorePatterns';
import { getAllJestConfigEntries } from './utils/getAllJestConfigEntries';
import { getOneForeignGlobalSetup } from './utils/getOneForeignGlobalSetup';
import { getOneForeignGlobalTeardown } from './utils/getOneForeignGlobalTeardown';

/**
 * .what = each integration template as shipped reads clean from the shipped-history lists alone,
 *         with no declared file to compare against
 * .why  = a repo that carries an older template is read against those lists once the template
 *         moves on. a key, entry, or hook file a template ships but the lists lack would read as a
 *         repo addition the day a later template drops it, and every such repo would halt on its
 *         next upgrade. this reddens the template edit that adds one without its list entry
 * .note = it reads tests-node and tests-expo alike, so it sits in `src/`, beside the other
 *         cross-practice tests; never at the root of `src/practices/`, where declapract reads each
 *         entry as a practice
 */
const TEMPLATES = ['tests-node', 'tests-expo'].flatMap((practice) => [
  {
    practice,
    contents: readFileSync(
      join(__dirname, 'practices', practice, 'best-practice', 'jest.integration.config.ts'),
      'utf-8',
    ),
  },
]);

describe('jest integration config shipped-history lists', () => {
  TEMPLATES.forEach((template) =>
    given(`[case] the ${template.practice} template as shipped, with no declared file`, () => {
      const entries = getAllJestConfigEntries({ contents: template.contents });

      then('the template reads as a config object', () => {
        expect(entries).not.toBeNull();
      });

      then('every top-level key is in the shipped-history keys', () => {
        expect(
          getAllForeignConfigKeys({ entries: entries ?? [], entriesDeclared: [] }),
        ).toEqual([]);
      });

      then('every ignore entry is in the shipped-history entries', () => {
        expect(
          getAllForeignIgnorePatterns({ entries: entries ?? [], entriesDeclared: [] }),
        ).toEqual([]);
      });

      then('its globalSetup and globalTeardown are owned files', () => {
        expect(getOneForeignGlobalSetup({ entries: entries ?? [] })).toBeNull();
        expect(getOneForeignGlobalTeardown({ entries: entries ?? [] })).toBeNull();
      });
    }),
  );
});
