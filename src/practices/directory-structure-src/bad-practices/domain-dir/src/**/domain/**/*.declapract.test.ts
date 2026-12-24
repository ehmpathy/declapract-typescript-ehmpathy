import { fix } from './*.declapract';

describe('domain-dir bad practice', () => {
  describe('fix edge cases', () => {
    it('should handle undefined content gracefully', async () => {
      const context = {
        relativeFilePath: 'src/domain/objects/User.ts',
      } as any;

      const result = await fix(undefined as any, context);

      expect(result.relativeFilePath).toEqual('src/domain.objects/User.ts');
      expect(result.contents).toBeNull();
      expect(result).toMatchSnapshot();
    });

    it('should handle empty content', async () => {
      const context = {
        relativeFilePath: 'src/domain/objects/Empty.ts',
      } as any;

      const result = await fix('', context);

      expect(result.relativeFilePath).toEqual('src/domain.objects/Empty.ts');
      expect(result.contents).toEqual('');
      expect(result).toMatchSnapshot();
    });

    it('should handle content with no imports (no transformation needed)', async () => {
      const contents = `export const VERSION = '1.0.0';
const internalHelper = () => {};
export class SimpleClass {}`;
      const context = {
        relativeFilePath: 'src/domain/objects/Simple.ts',
      } as any;

      const result = await fix(contents, context);

      expect(result.relativeFilePath).toEqual('src/domain.objects/Simple.ts');
      expect(result.contents).toEqual(contents);
      expect(result).toMatchSnapshot();
    });

    it('should handle content with only absolute imports (no relative transform)', async () => {
      const contents = `import { helper } from '@/src/utils/helper';
import { pkg } from 'external-package';`;
      const context = {
        relativeFilePath: 'src/domain/objects/WithAbsolute.ts',
      } as any;

      const result = await fix(contents, context);

      expect(result.relativeFilePath).toEqual('src/domain.objects/WithAbsolute.ts');
      expect(result.contents).toEqual(contents);
      expect(result).toMatchSnapshot();
    });
  });


  it('should move src/domain/objects/* to src/domain.objects/*', async () => {
    const contents = `export class User {}`;
    const context = {
      relativeFilePath: 'src/domain/objects/User.ts',
    } as any;

    const result = await fix(contents, context);

    expect(result.relativeFilePath).toEqual('src/domain.objects/User.ts');
    expect(result.contents).toEqual(contents);
    expect(result).toMatchSnapshot();
  });

  it('should move src/domain/* to src/domain.objects/*', async () => {
    const contents = `export const constants = {};`;
    const context = {
      relativeFilePath: 'src/domain/constants.ts',
    } as any;

    const result = await fix(contents, context);

    expect(result.relativeFilePath).toEqual('src/domain.objects/constants.ts');
    expect(result.contents).toEqual(contents);
    expect(result).toMatchSnapshot();
  });

  it('should move nested src/domain/objects/nested/* to src/domain.objects/nested/*', async () => {
    const contents = `export class Invoice {}`;
    const context = {
      relativeFilePath: 'src/domain/objects/nested/Invoice.ts',
    } as any;

    const result = await fix(contents, context);

    expect(result.relativeFilePath).toEqual(
      'src/domain.objects/nested/Invoice.ts',
    );
    expect(result.contents).toEqual(contents);
    expect(result).toMatchSnapshot();
  });

  it('should move nested _topublish/*/src/domain/* to _topublish/*/src/domain.objects/*', async () => {
    const contents = `export class Customer {}`;
    const context = {
      relativeFilePath:
        'src/_topublish/domain-glossary-price/src/domain/objects/Price.ts',
    } as any;

    const result = await fix(contents, context);

    expect(result.relativeFilePath).toEqual(
      'src/_topublish/domain-glossary-price/src/domain.objects/Price.ts',
    );
    expect(result.contents).toEqual(contents);
    expect(result).toMatchSnapshot();
  });

  it('should move non-ts files (catch-all)', async () => {
    const contents = `{"key": "value"}`;
    const context = {
      relativeFilePath: 'src/domain/objects/config.json',
    } as any;

    const result = await fix(contents, context);

    expect(result.relativeFilePath).toEqual('src/domain.objects/config.json');
    expect(result.contents).toEqual(contents);
    expect(result).toMatchSnapshot();
  });

  it('should handle null contents', async () => {
    const context = {
      relativeFilePath: 'src/domain/readme.md',
    } as any;

    const result = await fix(null, context);

    expect(result.relativeFilePath).toEqual('src/domain.objects/readme.md');
    expect(result.contents).toBeNull();
    expect(result).toMatchSnapshot();
  });

  it('should fix ./objects/ exports in domain/index.ts', async () => {
    const contents = `export * from './objects/User';
export * from './objects/Invoice';
export { Customer } from './objects/Customer';`;
    const context = {
      relativeFilePath: 'src/domain/index.ts',
    } as any;

    const result = await fix(contents, context);

    expect(result.relativeFilePath).toEqual('src/domain.objects/index.ts');
    expect(result.contents).toEqual(`export * from './User';
export * from './Invoice';
export { Customer } from './Customer';`);
    expect(result).toMatchSnapshot();
  });

  it('should fix mixed exports in domain/index.ts', async () => {
    const contents = `export * from './objects/User';
export * from './constants';
export { helpers } from './utils/helpers';`;
    const context = {
      relativeFilePath: 'src/domain/index.ts',
    } as any;

    const result = await fix(contents, context);

    expect(result.relativeFilePath).toEqual('src/domain.objects/index.ts');
    expect(result.contents).toEqual(`export * from './User';
export * from './constants';
export { helpers } from './utils/helpers';`);
    expect(result).toMatchSnapshot();
  });

  it('should repoint a non-index file in domain/ so each import names the same module', async () => {
    // domain/utils.ts → domain.objects/utils.ts, and domain/objects/User → domain.objects/User
    const contents = `import { User } from './objects/User';`;
    const context = {
      relativeFilePath: 'src/domain/utils.ts',
    } as any;

    const result = await fix(contents, context);

    expect(result.relativeFilePath).toEqual('src/domain.objects/utils.ts');
    expect(result.contents).toEqual(`import { User } from './User';`);
    expect(result).toMatchSnapshot();
  });

  it('should remove barrel export from ./objects in domain/index.ts', async () => {
    const contents = `export * from './objects';
export * from './constants';`;
    const context = {
      relativeFilePath: 'src/domain/index.ts',
    } as any;

    const result = await fix(contents, context);

    expect(result.relativeFilePath).toEqual('src/domain.objects/index.ts');
    expect(result.contents).toEqual(`export * from './constants';`);
    expect(result.contents).not.toContain('./objects');
    expect(result).toMatchSnapshot();
  });

  describe('relative import fix for domain/objects/ files', () => {
    it('should fix ../ to ./ for files in domain/objects/', async () => {
      const contents = `import { constants } from '../constants';`;
      const context = {
        relativeFilePath: 'src/domain/objects/Invoice.ts',
      } as any;

      const result = await fix(contents, context);

      expect(result.relativeFilePath).toEqual('src/domain.objects/Invoice.ts');
      expect(result.contents).toEqual(
        `import { constants } from './constants';`,
      );
      expect(result).toMatchSnapshot();
    });

    it('should fix ../../ to ../ for files in domain/objects/', async () => {
      const contents = `import { calculate } from '../../logic/calculate';`;
      const context = {
        relativeFilePath: 'src/domain/objects/Invoice.ts',
      } as any;

      const result = await fix(contents, context);

      expect(result.relativeFilePath).toEqual('src/domain.objects/Invoice.ts');
      expect(result.contents).toEqual(
        `import { calculate } from '../logic/calculate';`,
      );
      expect(result).toMatchSnapshot();
    });

    it('should fix multiple relative imports in domain/objects/ file', async () => {
      const contents = `import { constants } from '../constants';
import { helpers } from '../utils/helpers';
import { calculate } from '../../logic/calculate';
import { User } from './User';`;
      const context = {
        relativeFilePath: 'src/domain/objects/Invoice.ts',
      } as any;

      const result = await fix(contents, context);

      expect(result.contents).toEqual(`import { constants } from './constants';
import { helpers } from './utils/helpers';
import { calculate } from '../logic/calculate';
import { User } from './User';`);
      expect(result).toMatchSnapshot();
    });

    it('[#848.4] should fix a bare .. specifier for files in domain/objects/', async () => {
      const contents = `import { Quote } from '..';
import type { Wave } from '../';
export { Deep } from '../..';
import { calculate } from '../../logic/calculate';
import { odd } from '..foo';`;
      const context = {
        relativeFilePath: 'src/domain/objects/Invoice.ts',
      } as any;

      const result = await fix(contents, context);

      expect(result.contents).toEqual(`import { Quote } from '.';
import type { Wave } from './';
export { Deep } from '..';
import { calculate } from '../logic/calculate';
import { odd } from '..foo';`);

      // idempotent: the output is a fixed point at its relocated path (no depth to rewrite twice)
      const twice = await fix(result.contents!, {
        relativeFilePath: result.relativeFilePath,
      } as any);
      expect(twice.contents).toEqual(result.contents);
    });

    it('should not modify ./ imports (same directory)', async () => {
      const contents = `import { User } from './User';`;
      const context = {
        relativeFilePath: 'src/domain/objects/Invoice.ts',
      } as any;

      const result = await fix(contents, context);

      expect(result.contents).toEqual(`import { User } from './User';`);
      expect(result).toMatchSnapshot();
    });

    it('should not modify relative imports for files NOT in domain/objects/', async () => {
      const contents = `import { constants } from '../constants';`;
      const context = {
        relativeFilePath: 'src/domain/utils.ts',
      } as any;

      const result = await fix(contents, context);

      // file is in domain/, not domain/objects/, so imports unchanged
      expect(result.contents).toEqual(
        `import { constants } from '../constants';`,
      );
      expect(result).toMatchSnapshot();
    });

    it('should handle re-exports in domain/objects/ files', async () => {
      const contents = `export { constants } from '../constants';
export * from '../types';`;
      const context = {
        relativeFilePath: 'src/domain/objects/index.ts',
      } as any;

      const result = await fix(contents, context);

      expect(result.contents).toEqual(`export { constants } from './constants';
export * from './types';`);
      expect(result).toMatchSnapshot();
    });

    it('should repoint relative imports for nested files in domain/objects/nested/, at every depth', async () => {
      // domain/objects/nested/Deep.ts → domain.objects/nested/Deep.ts: one dir up, as a direct child moves
      // '../User' (old domain/objects/User → domain.objects/User) still names its module, so it stays
      // '../../constants' (old domain/constants → domain.objects/constants) now reads '../constants'
      const contents = `import { User } from '../User';
import { constants } from '../../constants';`;
      const context = {
        relativeFilePath: 'src/domain/objects/nested/Deep.ts',
      } as any;

      const result = await fix(contents, context);

      expect(result.relativeFilePath).toEqual(
        'src/domain.objects/nested/Deep.ts',
      );
      expect(result.contents).toEqual(`import { User } from '../User';
import { constants } from '../constants';`);
      expect(result).toMatchSnapshot();
    });

    it('should repoint a nested barrel in domain/objects/sub/, as any nested file', async () => {
      // .teeth = a barrel-only branch that repoints direct children alone leaves '../../constants',
      //          which names src/constants after the move; the adopter's build breaks
      const contents = `export * from './Leaf';
export { constants } from '../../constants';`;
      const result = await fix(contents, {
        relativeFilePath: 'src/domain/objects/sub/index.ts',
      } as any);

      expect(result.relativeFilePath).toEqual('src/domain.objects/sub/index.ts');
      expect(result.contents).toEqual(`export * from './Leaf';
export { constants } from '../constants';`);
    });

    it('should repoint require and jest.mock specifiers, and leave every other string as written', async () => {
      // .teeth = an `import|export … '…'` scan rewrote `export const OUT = '../out'` and skipped
      //          `require` and `jest.mock`, so a test's mock named a module that moved away
      const contents = `export const OUT = '../out';
const { constants } = require('../constants');
jest.mock('../constants');
const lazy = () => import('../constants');`;
      const result = await fix(contents, {
        relativeFilePath: 'src/domain/objects/Invoice.ts',
      } as any);

      expect(result.contents).toEqual(`export const OUT = '../out';
const { constants } = require('./constants');
jest.mock('./constants');
const lazy = () => import('./constants');`);
    });
  });

  /**
   * .what = the twice-applied clamp (rule.require.idempotent-fixes): feed fix its own output — the
   *         relocated path AND the rewritten contents — and assert zero change.
   * .why  = the declared glob is `src/**\/domain/**\/*`: it needs a path segment equal to `domain`.
   *         a relocated path with no such segment is never matched again, so declapract never
   *         re-runs this fix on it — that IS the convergence. and if the fix were re-run anyway,
   *         the path and the contents must hold still, so the two proofs agree.
   */
  describe('idempotency (twice applied)', () => {
    const TWICE_CASES = [
      {
        description: 'a direct child of domain/objects/, with a relative import',
        relativeFilePath: 'src/domain/objects/Invoice.ts',
        contents: `import { constants } from '../constants';
import { calculate } from '../../logic/calculate';`,
      },
      {
        description: 'an outer domain/index.ts barrel with ./objects/ exports',
        relativeFilePath: 'src/domain/index.ts',
        contents: `export * from './objects/User';
export * from './constants';`,
      },
      {
        description: 'a nested file under domain/objects/nested/',
        relativeFilePath: 'src/domain/objects/nested/Deep.ts',
        contents: `import { User } from '../User';`,
      },
      {
        description: 'a nested barrel under domain/objects/sub/',
        relativeFilePath: 'src/domain/objects/sub/index.ts',
        contents: `export * from './Leaf';
export { constants } from '../../constants';`,
      },
      {
        description: 'a _topublish package domain dir',
        relativeFilePath:
          'src/_topublish/domain-glossary-price/src/domain/objects/Price.ts',
        contents: `export class Price {}`,
      },
      {
        description: 'a path with two adjacent domain segments',
        relativeFilePath: 'src/domain/domain/Wave.ts',
        contents: `export class Wave {}`,
      },
    ];

    TWICE_CASES.map((thisCase) =>
      it(`converges after one pass: ${thisCase.description}`, async () => {
        const once = await fix(thisCase.contents, {
          relativeFilePath: thisCase.relativeFilePath,
        } as any);

        // the relocated path holds no `domain` segment, so the glob cannot match it again
        expect(once.relativeFilePath!.split('/')).not.toContain('domain');

        // and a re-run over its own output changes zero — path and contents alike
        const twice = await fix(once.contents ?? null, {
          relativeFilePath: once.relativeFilePath,
        } as any);
        expect(twice.relativeFilePath).toEqual(once.relativeFilePath);
        expect(twice.contents).toEqual(once.contents);
      }),
    );
  });
});
