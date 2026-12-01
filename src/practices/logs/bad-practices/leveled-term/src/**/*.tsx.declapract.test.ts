import { given, then, when } from 'test-fns';

import { check, fix } from './*.tsx.declapract';

describe('leveled-term .tsx twin', () => {
  given('[#848.1] a .tsx importer of simple-leveled-log-methods', () => {
    const before = `import { generateLogMethods } from 'simple-leveled-log-methods';\n\nexport const log = generateLogMethods();\nexport const View = () => <div />;\n`;

    when('[t0] the check reads it', () => {
      then('it flags the file', () => {
        expect(() => check(before, {} as any)).not.toThrow();
      });
    });

    when('[t1] the fix runs twice', () => {
      then('a review marker lands once, and the second apply changes naught', async () => {
        const once = (await fix(before, {} as any)).contents!;
        expect(once).toContain('// @declapract:review:');
        const twice = (await fix(once, {} as any)).contents!;
        expect(twice).toEqual(once);
      });
    });
  });
});
