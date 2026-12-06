import { given, then, when } from 'test-fns';

import { check, fix } from './*.ts.declapract';

const context = { relativeFilePath: 'src/domain.objects/Price.ts' } as any;

describe('simple-type-guards import move', () => {
  given('[#848.2] a file that imports symbols that type-fns also exports', () => {
    const before = `import { isPresent, createIsOfEnum } from 'simple-type-guards';
import type { HasMetadata } from 'simple-type-guards';
import {
  type HasMetadata as Meta,
  isPresent as present,
} from 'simple-type-guards';
export { isPresent } from "simple-type-guards";
`;

    when('[t0] the check reads it', () => {
      then('it flags the file', () => {
        expect(() => check(before, context)).not.toThrow();
      });
    });

    when('[t1] the fix runs twice', () => {
      then('each import reads from type-fns, and the second apply changes naught', async () => {
        const once = (await fix(before, context)).contents!;
        expect(once).toContain("import { isPresent, createIsOfEnum } from 'type-fns';");
        expect(once).toContain("import type { HasMetadata } from 'type-fns';");
        expect(once).toContain("} from 'type-fns';");
        expect(once).toContain("export { isPresent } from 'type-fns';");
        expect(once).not.toContain('simple-type-guards');
        const twice = (await fix(once, context)).contents!;
        expect(twice).toEqual(once);
        expect(() => check(once, context)).toThrow();
      });
    });
  });

  given('[#848.2] a file that imports a symbol with no type-fns twin', () => {
    const before = `import { isPresent, isANumber } from 'simple-type-guards';\n`;

    when('[t0] the check and the fix run', () => {
      then('the check flags it, and the fix returns the file as found, so the plan reads manual', async () => {
        expect(() => check(before, context)).not.toThrow();
        expect((await fix(before, context)).contents).toEqual(before);
      });
    });
  });

  given('[#848.2] a file with a namespace import of simple-type-guards', () => {
    const before = `import * as guards from 'simple-type-guards';\n`;

    when('[t0] the fix runs', () => {
      then('it returns the file as found, since no named symbol pairs', async () => {
        expect((await fix(before, context)).contents).toEqual(before);
      });
    });
  });

  given('[#848.2] a file with one twinned clause and one namespace import', () => {
    const before = `import { isPresent } from 'simple-type-guards';\nimport * as guards from 'simple-type-guards';\n`;

    when('[t0] the fix runs', () => {
      then('it leaves the whole file as found, never half moved', async () => {
        expect((await fix(before, context)).contents).toEqual(before);
      });
    });
  });
});
