import type { FileCheckFunction, FileFixFunction } from 'declapract';
import { ConstraintError } from 'helpful-errors';

import { getAllForeignConfigKeys } from './getAllForeignConfigKeys';
import { getAllForeignIgnorePatterns } from './getAllForeignIgnorePatterns';
import { getOneForeignGlobalSetup } from './getOneForeignGlobalSetup';
import { getOneForeignGlobalTeardown } from './getOneForeignGlobalTeardown';

/**
 * .what = each addition a repo made to its integration config, which the template would drop
 * .why  = check and fix read this one source, so fix can never drop what check refused
 */
const getAllRepoAdditions = (input: {
  contents: string | null;
  declared: string | null;
}): {
  globalSetup: string | null;
  globalTeardown: string | null;
  ignorePatterns: string[];
  configKeys: string[];
} => ({
  globalSetup: getOneForeignGlobalSetup({ contents: input.contents }),
  globalTeardown: getOneForeignGlobalTeardown({ contents: input.contents }),
  ignorePatterns: getAllForeignIgnorePatterns(input),
  configKeys: getAllForeignConfigKeys(input),
});

/**
 * .what = one line per addition: what the template would drop, and where the repo moves it
 */
const getAllRepoAdditionLines = (input: {
  additions: ReturnType<typeof getAllRepoAdditions>;
}): string[] => [
  ...(input.additions.globalSetup
    ? [
        `globalSetup '${input.additions.globalSetup}' would be replaced, and that setup would stop. move it into jest.integration.prepare.repo.ts (default-export the async setup; import by relative path, since a globalSetup loads before moduleNameMapper), which jest.integration.prepare.ts runs and an upgrade never writes; then point globalSetup at './jest.integration.prepare.ts'`,
      ]
    : []),
  ...(input.additions.globalTeardown
    ? [
        `globalTeardown '${input.additions.globalTeardown}' would be replaced by the autoprune teardown, and that cleanup would stop. jest runs one globalTeardown and no repo seam for it ships, so this file stays the repo's: have your teardown also await 'test-fns/autoprune.teardown.jest', or move the cleanup into the suite's afterAll`,
      ]
    : []),
  ...(input.additions.ignorePatterns.length
    ? [
        `testPathIgnorePatterns entries would drop, so the suites they skip would run again: ${input.additions.ignorePatterns.join(', ')}. move them into jest.integration.excludes.ts (default-export the array), which the template spreads and an upgrade never writes`,
      ]
    : []),
  ...(input.additions.configKeys.length
    ? [
        `config keys no template sets would drop: ${input.additions.configKeys.join(', ')}. jest reads each per suite too, so set it where the suite needs it (e.g. jest.setTimeout in jest.integration.env.ts for testTimeout), or keep this file as the repo's own`,
      ]
    : []),
];

/**
 * .what = best-practice check for a jest integration config template: equals the declared file,
 *         and refuses a config that carries a repo addition the template would drop
 * .note = throw = violated, return = followed
 */
const check: FileCheckFunction = (contents, context) => {
  const additions = getAllRepoAdditions({
    contents,
    declared: context.declaredFileContents ?? null,
  });
  const lines = getAllRepoAdditionLines({ additions });
  if (lines.length)
    throw new ConstraintError(
      `${context.relativeFilePath} carries repo additions the template would drop:\n${Array.from(lines, (line) => `  - ${line}`).join('\n')}`,
      { relativeFilePath: context.relativeFilePath, ...additions },
    );
  if (contents !== context.declaredFileContents)
    throw new ConstraintError(
      `${context.relativeFilePath} differs from the declared template`,
      { relativeFilePath: context.relativeFilePath },
    );
};

/**
 * .what = write the declared file, unless the repo's config carries an addition the template drops
 * .why  = declapract plans a file as manual when a failed check has no fix that changes the file;
 *         for a foreign globalSetup (#821), globalTeardown, ignore entry (#829 #849), or config key
 *         this returns the contents as found, so the plan is manual and apply never drops it
 */
const fix: FileFixFunction = (contents, context) => {
  const additions = getAllRepoAdditions({
    contents,
    declared: context.declaredFileContents ?? null,
  });
  if (getAllRepoAdditionLines({ additions }).length) return { contents };
  return { contents: context.declaredFileContents };
};

/**
 * .what = the check + fix pair for a jest integration config, shared by tests-node and tests-expo
 * .why  = one declaration per practice spreads it, so both refuse a repo addition alike
 */
export const genJestIntegrationConfigDeclaration = (): {
  check: FileCheckFunction;
  fix: FileFixFunction;
} => ({ check, fix });
