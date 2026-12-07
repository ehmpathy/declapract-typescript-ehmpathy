import { given, then, when } from 'test-fns';

import { asSourceWithUseKeyrackRepointed } from './asSourceWithUseKeyrackRepointed';

const TEST_CASES = [
  {
    description: 'repoints a relative import of the old practice copy from its local test',
    given: {
      relativeFilePath: 'src/.test/useKeyrack.test.ts',
      contents: `import { useKeyrack } from './useKeyrack';`,
    },
    expect: { contents: `import { useKeyrack } from '../infra/useKeyrack.prep';` },
  },
  {
    description: 'repoints a relative import of a hand copy from a command two dirs deep',
    given: {
      relativeFilePath: 'src/contract/commands/getInvoicesByProvider.ts',
      contents: `import { useKeyrack } from '../../infra/useKeyrack';`,
    },
    expect: { contents: `import { useKeyrack } from '../../infra/useKeyrack.prep';` },
  },
  {
    description: 'repoints each alias in the form the file wrote, @/src/ and the legacy @src/',
    given: {
      relativeFilePath: 'src/contract/commands/setInvoiceIssued.ts',
      contents: [
        `import { useKeyrack } from '@/src/infra/useKeyrack';`,
        `import { useKeyrack as useKeyrackLegacy } from '@src/.test/useKeyrack';`,
      ].join('\n'),
    },
    expect: {
      contents: [
        `import { useKeyrack } from '@/src/infra/useKeyrack.prep';`,
        `import { useKeyrack as useKeyrackLegacy } from '@src/infra/useKeyrack.prep';`,
      ].join('\n'),
    },
  },
  {
    description: 'repoints a require and a jest.mock, each quote kind kept',
    given: {
      relativeFilePath: 'src/infra/useKeyrack.test.ts',
      contents: [
        `const { useKeyrack } = require("./useKeyrack");`,
        'jest.mock(`./useKeyrack`);',
      ].join('\n'),
    },
    expect: {
      contents: [
        `const { useKeyrack } = require("./useKeyrack.prep");`,
        'jest.mock(`./useKeyrack.prep`);',
      ].join('\n'),
    },
  },
  {
    description: 'repoints a side-effect import and a re-export',
    given: {
      relativeFilePath: 'src/.test/setup.ts',
      contents: [`import './useKeyrack';`, `export { useKeyrack } from './useKeyrack';`].join('\n'),
    },
    expect: {
      contents: [
        `import '../infra/useKeyrack.prep';`,
        `export { useKeyrack } from '../infra/useKeyrack.prep';`,
      ].join('\n'),
    },
  },
  {
    description: 'leaves a quoted path outside an import position as written: data, never a specifier',
    given: {
      relativeFilePath: 'src/.test/prepare.test.ts',
      contents: [
        `expect(contents).toContain("./useKeyrack");`,
        `const hint = './useKeyrack';`,
        'console.log(`see ./useKeyrack`);',
      ].join('\n'),
    },
    expect: {
      contents: [
        `expect(contents).toContain("./useKeyrack");`,
        `const hint = './useKeyrack';`,
        'console.log(`see ./useKeyrack`);',
      ].join('\n'),
    },
  },
  {
    description: 'repoints jest.requireMock and jest.setMock, and an esm specifier with a .js extension that stays as written',
    given: {
      relativeFilePath: 'src/.test/prepare.test.ts',
      contents: [
        `const mocked = jest.requireMock('./useKeyrack');`,
        `jest.setMock('./useKeyrack', mocked);`,
        `import { useKeyrack } from './useKeyrack.js';`,
      ].join('\n'),
    },
    expect: {
      contents: [
        `const mocked = jest.requireMock('../infra/useKeyrack.prep');`,
        `jest.setMock('../infra/useKeyrack.prep', mocked);`,
        `import { useKeyrack } from '../infra/useKeyrack.prep.js';`,
      ].join('\n'),
    },
  },
  {
    description: 'repoints an import-equals require and an import type',
    given: {
      relativeFilePath: 'src/.test/prepare.test.ts',
      contents: [
        `import keyrackUtil = require('./useKeyrack');`,
        `type KeyrackUtil = typeof import('./useKeyrack');`,
        `type UseKeyrack = import('./useKeyrack').UseKeyrackInput;`,
      ].join('\n'),
    },
    expect: {
      contents: [
        `import keyrackUtil = require('../infra/useKeyrack.prep');`,
        `type KeyrackUtil = typeof import('../infra/useKeyrack.prep');`,
        `type UseKeyrack = import('../infra/useKeyrack.prep').UseKeyrackInput;`,
      ].join('\n'),
    },
  },
  {
    description: 'leaves a comment and a string that name an import as written, and repoints the real one',
    given: {
      relativeFilePath: 'src/.test/prepare.test.ts',
      contents: [
        `// copied from './useKeyrack'`,
        `const hint = "see from './useKeyrack'";`,
        `import { useKeyrack } from './useKeyrack';`,
      ].join('\n'),
    },
    expect: {
      contents: [
        `// copied from './useKeyrack'`,
        `const hint = "see from './useKeyrack'";`,
        `import { useKeyrack } from '../infra/useKeyrack.prep';`,
      ].join('\n'),
    },
  },
  {
    description: 'leaves an import of src/infra/useKeyrack.prep as written, relative or alias',
    given: {
      relativeFilePath: 'src/contract/commands/setProspectsAsExpired.ts',
      contents: [
        `import { useKeyrack } from '../../infra/useKeyrack.prep';`,
        `import { useKeyrack as again } from '@/src/infra/useKeyrack.prep';`,
      ].join('\n'),
    },
    expect: {
      contents: [
        `import { useKeyrack } from '../../infra/useKeyrack.prep';`,
        `import { useKeyrack as again } from '@/src/infra/useKeyrack.prep';`,
      ].join('\n'),
    },
  },
  {
    description: 'leaves a package specifier, a two-deep copy, and a longer module name as written',
    given: {
      relativeFilePath: 'src/contract/commands/a.ts',
      contents: [
        `import { useKeyrack } from 'rhachet/useKeyrack';`,
        `import { useKeyrack as infra } from '../../.test/infra/useKeyrack';`,
        `import { useKeyrackForAcceptance } from '../../infra/useKeyrackForAcceptance';`,
      ].join('\n'),
    },
    expect: {
      contents: [
        `import { useKeyrack } from 'rhachet/useKeyrack';`,
        `import { useKeyrack as infra } from '../../.test/infra/useKeyrack';`,
        `import { useKeyrackForAcceptance } from '../../infra/useKeyrackForAcceptance';`,
      ].join('\n'),
    },
  },
];

describe('asSourceWithUseKeyrackRepointed', () => {
  TEST_CASES.forEach((thisCase) =>
    given(`[case] ${thisCase.description}`, () => {
      when('[t0] the source is repointed', () => {
        const output = asSourceWithUseKeyrackRepointed(thisCase.given);

        then('it reads as expected', () => {
          expect(output).toEqual(thisCase.expect.contents);
        });

        then('a second repoint changes no byte (a fixed point)', () => {
          const twice = asSourceWithUseKeyrackRepointed({
            relativeFilePath: thisCase.given.relativeFilePath,
            contents: output,
          });
          expect(twice).toEqual(output);
        });
      });
    }),
  );
});
