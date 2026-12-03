import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { given, then } from 'test-fns';

import { getAllForeignConfigKeys } from './getAllForeignConfigKeys';
import { getAllForeignIgnorePatterns } from './getAllForeignIgnorePatterns';
import { getOneForeignGlobalSetup } from './getOneForeignGlobalSetup';
import { getOneForeignGlobalTeardown } from './getOneForeignGlobalTeardown';

/**
 * .what = each integration template as shipped reads clean from the shipped-history lists alone,
 *         with no declared file to compare against
 * .why  = a repo that carries an older template is read against those lists once the template
 *         moves on. a key, entry, or hook file a template ships but the lists lack would read as a
 *         repo addition the day a later template drops it, and every such repo would halt on its
 *         next upgrade. this reddens the template edit that adds one without its list entry
 */
const TEMPLATES = ['tests-node', 'tests-expo'].flatMap((practice) => [
  {
    practice,
    contents: readFileSync(
      join(__dirname, '..', 'practices', practice, 'best-practice', 'jest.integration.config.ts'),
      'utf-8',
    ),
  },
]);

describe('jest integration config shipped-history lists', () => {
  TEMPLATES.forEach((template) =>
    given(`[case] the ${template.practice} template as shipped, with no declared file`, () => {
      then('every top-level key is in the shipped-history keys', () => {
        expect(
          getAllForeignConfigKeys({ contents: template.contents, declared: null }),
        ).toEqual([]);
      });

      then('every ignore entry is in the shipped-history entries', () => {
        expect(
          getAllForeignIgnorePatterns({ contents: template.contents, declared: null }),
        ).toEqual([]);
      });

      then('its globalSetup and globalTeardown are owned files', () => {
        expect(getOneForeignGlobalSetup({ contents: template.contents })).toBeNull();
        expect(getOneForeignGlobalTeardown({ contents: template.contents })).toBeNull();
      });
    }),
  );
});
