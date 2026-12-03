import { asCodeWithoutComments } from './asCodeWithoutComments';

/**
 * .what = the globalSetup values a jest integration config may carry without a repo file lost
 * .why  = the practice's own prepare file, and the bare autoprune setup the template once shipped
 *         (which the prepare file composes, so its replacement drops no repo-owned setup)
 */
const GLOBAL_SETUP_OWNED = [
  'jest.integration.prepare.ts',
  'jest.integration.prepare',
  'test-fns/autoprune.setup.jest',
];

/**
 * .what = the `globalSetup` a repo's integration config points at, when it is not the practice's
 * .why  = jest allows ONE globalSetup, and the template sets it to `./jest.integration.prepare.ts`;
 *         a repo's own setup file would be replaced in silence, and its wake or seed would stop
 *         (#821). returns null when the config is absent, sets no globalSetup, or names an owned one.
 *         a value that is no string literal (a call such as `path.join(…)`) is returned as its
 *         expression: its target cannot be read, so it is treated as the repo's own, never dropped
 */
export const getOneForeignGlobalSetup = (input: {
  contents: string | null;
}): string | null => {
  if (!input.contents) return null;

  // drop comments first, so a commented-out line is never read as the live one
  const code = asCodeWithoutComments({ source: input.contents });
  const found = code.match(/globalSetup\s*:\s*([^\n]*)/);
  if (!found) return null;
  const remainder = (found[1] ?? '').trim();

  // a value that is no string literal names a setup whose target cannot be read; return it whole
  const literal = remainder.match(/^(['"`])(.*?)\1/);
  if (!literal) {
    const expression = remainder.replace(/,\s*$/, '').trim();
    return ['', 'undefined', 'null'].includes(expression) ? null : expression;
  }

  // an empty globalSetup names no file, so no repo setup is lost
  const value = literal[2] ?? '';
  if (!value) return null;
  const normal = value.replace(/^\.\//, '');
  if (GLOBAL_SETUP_OWNED.includes(normal)) return null;
  return value;
};
