import { given, then, when } from 'test-fns';

import { check, fix } from './*.tsx.declapract';

describe('npm-uuidv4 .tsx twin', () => {
  given('[#848.1] a .tsx importer of uuidv4', () => {
    const before = `import { uuid } from 'uuidv4';\n\nexport const View = () => <div id={uuid()} />;\n`;

    when('[t0] the check reads it', () => {
      then('it flags the file', () => {
        expect(() => check(before, {} as any)).not.toThrow();
      });
    });

    when('[t1] the fix runs twice', () => {
      then('uuid-fns replaces uuidv4, and the second apply changes naught', async () => {
        const once = (await fix(before, {} as any)).contents!;
        expect(once).toContain("import { getUuid as uuid } from 'uuid-fns'");
        expect(once).not.toContain('uuidv4');
        const twice = (await fix(once, {} as any)).contents!;
        expect(twice).toEqual(once);
        expect(() => check(once, {} as any)).toThrow();
      });
    });
  });
});
