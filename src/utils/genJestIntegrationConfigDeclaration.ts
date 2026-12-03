import type { FileCheckFunction, FileFixFunction } from 'declapract';
import { ConstraintError } from 'helpful-errors';

import { getOneForeignGlobalSetup } from './getOneForeignGlobalSetup';

/**
 * .what = best-practice check for a jest integration config template: equals the declared file,
 *         and refuses a config whose globalSetup is a repo's own file
 * .note = throw = violated, return = followed
 */
const check: FileCheckFunction = (contents, context) => {
  const foreign = getOneForeignGlobalSetup({ contents });
  if (foreign)
    throw new ConstraintError(
      `${context.relativeFilePath} sets globalSetup to '${foreign}', which the template would replace, and that setup would stop. move it into jest.integration.prepare.repo.ts (default-export the async setup), which jest.integration.prepare.ts runs and an upgrade never writes; then point globalSetup at './jest.integration.prepare.ts'`,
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
const fix: FileFixFunction = (contents, context) => {
  if (getOneForeignGlobalSetup({ contents })) return { contents };
  return { contents: context.declaredFileContents };
};

/**
 * .what = the check + fix pair for a jest integration config, shared by tests-node and tests-expo
 * .why  = one declaration per practice spreads it, so both refuse a foreign globalSetup alike
 */
export const genJestIntegrationConfigDeclaration = (): {
  check: FileCheckFunction;
  fix: FileFixFunction;
} => ({ check, fix });
