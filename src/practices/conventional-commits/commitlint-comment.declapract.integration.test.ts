import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { given, then, when } from 'test-fns';

/**
 * .what = the clamp on the `cont` type comment of the commitlint config template
 * .why  = [#826] the comment was truncated to `within a p`, and every adopter carried it
 * .teeth = restore the truncated comment and the case reddens
 */
describe('commitlint config comments', () => {
  given('[#826] the commitlint.config.js template', () => {
    when('[t0] the template is read', () => {
      const template = readFileSync(
        join(__dirname, 'best-practice/commitlint.config.js'),
        'utf8',
      );

      then('the cont comment reads `continue progress within a pr`', () => {
        expect(template).toMatch(/'cont',\s*\/\/ continue progress within a pr\n/);
      });
    });
  });
});
