import { given, then, when } from 'test-fns';

import { check, fix } from './*.tsx.declapract';

describe('old-import-paths .tsx twin', () => {
  given('[#848.1] a .tsx importer of an old dir path', () => {
    const before = `import { Widget } from '../logic/getWidget';\n\nexport const View = () => <div />;\n`;
    const context = { relativeFilePath: 'src/view/View.tsx' } as any;

    when('[t0] the check reads it', () => {
      then('it flags the file', () => {
        expect(() => check(before, context)).not.toThrow();
      });
    });

    when('[t1] the fix runs twice', () => {
      then('the path is repointed, and the second apply changes naught', async () => {
        const once = (await fix(before, context)).contents!;
        expect(once).toContain("'../domain.operations/getWidget'");
        const twice = (await fix(once, context)).contents!;
        expect(twice).toEqual(once);
        expect(() => check(once, context)).toThrow();
      });
    });
  });
});
