import { given, then } from 'test-fns';

import { asModuleSpecifiersReplaced } from './asModuleSpecifiersReplaced';

/**
 * .what = the module specifier reader every source fixer shares
 * .why  = a fix that rewrites a string outside a module form corrupts a comment, a template, or a
 *         fixture; one that misses a module form leaves an import that no longer resolves
 * .teeth = read specifiers by regex and [case2] and [case3] redden; drop a module form from the
 *          visitor and its line in [case1] reddens
 */
const replace = ({ specifier }: { specifier: string }): string =>
  specifier.replace(/^\.\.\/x$/, '../y');

const TEST_CASES = [
  {
    description: '[case1] each module form is repointed',
    relativeFilePath: 'src/a.ts',
    contents: [
      `import a from '../x';`,
      `export * from '../x';`,
      `import b = require('../x');`,
      `const c = require('../x');`,
      `const d = import('../x');`,
      `jest.mock('../x');`,
      `type E = import('../x').E;`,
      `declare module '../x' {}`,
      '',
    ].join('\n'),
    output: [
      `import a from '../y';`,
      `export * from '../y';`,
      `import b = require('../y');`,
      `const c = require('../y');`,
      `const d = import('../y');`,
      `jest.mock('../y');`,
      `type E = import('../y').E;`,
      `declare module '../y' {}`,
      '',
    ].join('\n'),
  },
  {
    description: '[case2] a specifier named in a comment is left as written',
    relativeFilePath: 'src/a.ts',
    contents: `// import a from '../x';\n/* require('../x') */\nexport const a = 1;\n`,
    output: `// import a from '../x';\n/* require('../x') */\nexport const a = 1;\n`,
  },
  {
    description: '[case3] a specifier inside a template or a plain string is left as written',
    relativeFilePath: 'src/a.ts',
    contents: "const fixture = `import a from '../x';`;\nconst text = \"require('../x')\";\n",
    output: "const fixture = `import a from '../x';`;\nconst text = \"require('../x')\";\n",
  },
  {
    description: '[case4] a tsx file parses as tsx, and its import is repointed',
    relativeFilePath: 'src/a.tsx',
    contents: `import a from '../x';\nexport const A = () => <div>{a}</div>;\n`,
    output: `import a from '../y';\nexport const A = () => <div>{a}</div>;\n`,
  },
  {
    description: '[case5] a file that is no source is returned as found',
    relativeFilePath: 'readme.md',
    contents: `import a from '../x';\n`,
    output: `import a from '../x';\n`,
  },
  {
    description: '[case6] a call that is no module call is left as written',
    relativeFilePath: 'src/a.ts',
    contents: `const a = load('../x');\njest.fn('../x');\n`,
    output: `const a = load('../x');\njest.fn('../x');\n`,
  },
];

describe('asModuleSpecifiersReplaced', () => {
  given('[case7] one source read twice, with two transforms', () => {
    // .teeth = cache the replaced contents rather than the spans and the second transform reads the first's result
    const contents = `import a from '../x';\n`;

    then('each call applies its own transform to the same source', () => {
      const first = asModuleSpecifiersReplaced({
        contents,
        relativeFilePath: 'src/a.ts',
        replace,
      });
      const second = asModuleSpecifiersReplaced({
        contents,
        relativeFilePath: 'src/a.ts',
        replace: ({ specifier }) => specifier.replace('../x', '../z'),
      });
      expect(first).toEqual(`import a from '../y';\n`);
      expect(second).toEqual(`import a from '../z';\n`);
    });
  });

  TEST_CASES.forEach((thisCase) =>
    given(thisCase.description, () => {
      then('it rewrites exactly the module specifiers', () => {
        expect(
          asModuleSpecifiersReplaced({
            contents: thisCase.contents,
            relativeFilePath: thisCase.relativeFilePath,
            replace,
          }),
        ).toEqual(thisCase.output);
      });
    }),
  );
});
