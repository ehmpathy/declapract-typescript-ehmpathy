import { asCodeWithoutComments } from './asCodeWithoutComments';

const TEST_CASES = [
  {
    description: 'drops a line comment',
    given: { source: "const a = 1; // note\nconst b = 2;\n" },
    expect: { output: 'const a = 1; \nconst b = 2;\n' },
  },
  {
    description: 'drops a whole-line comment',
    given: { source: "// globalSetup: './x.ts',\nglobalTeardown: 'y'\n" },
    expect: { output: "\nglobalTeardown: 'y'\n" },
  },
  {
    description: 'drops a block comment across lines',
    given: { source: 'a /* one\ntwo */ b' },
    expect: { output: 'a  b' },
  },
  {
    description: 'keeps a // inside a single-quoted string',
    given: { source: "const p = 'a//b'; // note" },
    expect: { output: "const p = 'a//b'; " },
  },
  {
    description: 'keeps a url inside a double-quoted string',
    given: { source: 'const u = "https://x.dev/a"; // note' },
    expect: { output: 'const u = "https://x.dev/a"; ' },
  },
  {
    description: 'keeps a /* inside a template literal',
    given: { source: 'const g = `src/*/a`;' },
    expect: { output: 'const g = `src/*/a`;' },
  },
  {
    description: 'keeps an escaped quote inside a string',
    given: { source: "const q = 'it\\'s // here'; // note" },
    expect: { output: "const q = 'it\\'s // here'; " },
  },
];

describe('asCodeWithoutComments', () => {
  TEST_CASES.forEach((thisCase) =>
    test(thisCase.description, () => {
      expect(asCodeWithoutComments(thisCase.given)).toEqual(thisCase.expect.output);
    }),
  );
});
