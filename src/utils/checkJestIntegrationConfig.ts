import type { FileCheckFunction, FileFixFunction } from 'declapract';
import { ConstraintError } from 'helpful-errors';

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
 *         (#821). returns null when the config is absent, names no literal, or names an owned one.
 */
export const getForeignGlobalSetup = (input: {
  contents: string | null;
}): string | null => {
  if (!input.contents) return null;

  // drop comments first, so a commented-out line is never read as the live one
  const code = input.contents
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
  const found = code.match(/globalSetup\s*:\s*(['"`])(.*?)\1/);
  if (!found) return null;

  const value = found[2]!;
  const normal = value.replace(/^\.\//, '');
  if (GLOBAL_SETUP_OWNED.includes(normal)) return null;
  return value;
};

/**
 * .what = best-practice check for a jest integration config template: equals the declared file,
 *         and refuses a config whose globalSetup is a repo's own file
 * .note = throw = violated, return = followed
 */
export const checkJestIntegrationConfig: FileCheckFunction = (
  contents,
  context,
) => {
  const foreign = getForeignGlobalSetup({ contents });
  if (foreign)
    throw new ConstraintError(
      `${context.relativeFilePath} sets globalSetup to '${foreign}', which the template would replace, and that setup would stop. wire '${foreign}' into jest.integration.prepare.ts, then point globalSetup at './jest.integration.prepare.ts'`,
      { relativeFilePath: context.relativeFilePath, globalSetup: foreign },
    );
  if (contents !== context.declaredFileContents)
    throw new ConstraintError(
      `${context.relativeFilePath} differs from the declared template`,
      { relativeFilePath: context.relativeFilePath },
    );
};

/**
 * .what = write the declared file, unless the repo's globalSetup is its own file
 * .why  = declapract plans a file as manual when a failed check has no fix that changes the file;
 *         for a foreign globalSetup this returns the contents as found, so the plan is manual and
 *         apply never drops the repo's setup (#821)
 */
export const fixJestIntegrationConfig: FileFixFunction = (contents, context) => {
  if (getForeignGlobalSetup({ contents })) return { contents };
  return { contents: context.declaredFileContents };
};
