import { given, then, when } from 'test-fns';

import { check, fix } from './*.ts.declapract';

describe('domain-value-object rename', () => {
  given('[#848.7] a file that imports and extends DomainValueObject', () => {
    const before = `import { DomainValueObject } from 'domain-objects';

export class Price extends DomainValueObject<Price> implements Price {}
export const isPrice = (input: unknown): input is Price => input instanceof DomainValueObject;
export class DomainValueObjectLike {}
`;

    when('[t0] the check reads it', () => {
      then('it flags the file', () => {
        expect(() => check(before, {} as any)).not.toThrow();
      });
    });

    when('[t1] the fix runs twice', () => {
      then('each whole-word usage is renamed, and the second apply changes naught', async () => {
        const once = (await fix(before, {} as any)).contents!;
        expect(once).toContain("import { DomainLiteral } from 'domain-objects';");
        expect(once).toContain('extends DomainLiteral<Price>');
        expect(once).toContain('instanceof DomainLiteral;');
        expect(once).toContain('DomainValueObjectLike'); // a longer name is left alone
        expect(once).not.toMatch(/\bDomainValueObject\b/);
        const twice = (await fix(once, {} as any)).contents!;
        expect(twice).toEqual(once);
        expect(() => check(once, {} as any)).toThrow();
      });
    });
  });
});
