import { given, then, when } from 'test-fns';

import { check, fix } from './*.tsx.declapract';

describe('simple-log-methods .tsx twin', () => {
  given('[#848.1] a .tsx importer of simple-log-methods', () => {
    const before = `import { generateLogMethods } from 'simple-log-methods';\n\nexport const log = generateLogMethods();\nexport const View = () => <div />;\n`;

    when('[t0] the check reads it', () => {
      then('it flags the file', () => {
        expect(() => check(before, {} as any)).not.toThrow();
      });
    });

    when('[t1] the fix runs twice', () => {
      then('sdk-logs replaces it, and the second apply changes naught', async () => {
        const once = (await fix(before, {} as any)).contents!;
        expect(once).toContain("from 'sdk-logs'");
        expect(once).not.toContain('simple-log-methods');
        const twice = (await fix(once, {} as any)).contents!;
        expect(twice).toEqual(once);
        expect(() => check(once, {} as any)).toThrow();
      });
    });
  });
});
