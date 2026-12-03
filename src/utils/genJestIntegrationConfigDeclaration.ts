import type { FileCheckFunction, FileFixFunction } from 'declapract';
import { ConstraintError, MalfunctionError } from 'helpful-errors';

import { getAllForeignConfigKeys } from './getAllForeignConfigKeys';
import { getAllForeignIgnorePatterns } from './getAllForeignIgnorePatterns';
import {
  getAllJestConfigEntries,
  type JestConfigEntry,
} from './getAllJestConfigEntries';
import { getOneForeignGlobalSetup } from './getOneForeignGlobalSetup';
import { getOneForeignGlobalTeardown } from './getOneForeignGlobalTeardown';

/**
 * .what = the entries of the declared template, or none when no template is declared
 * .why  = a template the reader cannot parse is the practice's defect, never the repo's: read as
 *         empty, it would report every repo key as an addition and blame the repo. it fails loud as
 *         a malfunction instead; the shipped-history parity test keeps each shipped template readable
 * .note = inside a check, declapract reads any throw as "violated" and prints its message as the
 *         plan's reason. so the class and the message carry the blame: `MalfunctionError` and "the
 *         practice ships a defect" name the practice, never the repo, as the party to fix
 */
const getAllDeclaredEntries = (input: {
  declared: string | null;
}): JestConfigEntry[] => {
  if (input.declared === null) return [];
  const entries = getAllJestConfigEntries({ contents: input.declared });
  if (entries) return entries;
  throw new MalfunctionError(
    'the declared jest integration template could not be read as a config object; the practice ships a defect',
    { hint: 'reshape the template as `const config = { … }` or `export default { … }`' },
  );
};

/**
 * .what = each addition a repo made to its integration config, which the template would drop
 * .why  = check and fix read this one source, so fix can never drop what check refused. the config
 *         is parsed once, here; a config with no readable object is named as unreadable, never read
 *         as empty, so no reader sees a config it cannot read
 */
const getAllRepoAdditions = (input: {
  contents: string | null;
  declared: string | null;
}): {
  unreadable: boolean;
  globalSetup: string | null;
  globalTeardown: string | null;
  ignorePatterns: string[];
  configKeys: string[];
} => {
  const none = {
    unreadable: false,
    globalSetup: null,
    globalTeardown: null,
    ignorePatterns: [],
    configKeys: [],
  };
  if (!input.contents) return none;
  const entries = getAllJestConfigEntries({ contents: input.contents });
  if (!entries) return { ...none, unreadable: true };
  const entriesDeclared = getAllDeclaredEntries({ declared: input.declared });
  return {
    unreadable: false,
    globalSetup: getOneForeignGlobalSetup({ entries }),
    globalTeardown: getOneForeignGlobalTeardown({ entries }),
    ignorePatterns: getAllForeignIgnorePatterns({ entries, entriesDeclared }),
    configKeys: getAllForeignConfigKeys({ entries, entriesDeclared }),
  };
};

/**
 * .what = one line per addition: what the template would drop, and where the repo moves it
 */
const getAllRepoAdditionLines = (input: {
  additions: ReturnType<typeof getAllRepoAdditions>;
}): string[] => [
  ...(input.additions.unreadable
    ? [
        `the config could not be read: it has no \`const config = { … }\` or \`export default { … }\` object literal (a \`module.exports\` or a computed config, say), so what the template would drop is unknown. reshape it as the template does, then rerun the plan to see each addition named`,
      ]
    : []),
  ...(input.additions.globalSetup
    ? [
        `globalSetup '${input.additions.globalSetup}' would be replaced, and that setup would stop. move it into jest.integration.prepare.repo.ts (default-export the async setup; import by relative path, since a globalSetup loads before moduleNameMapper), which jest.integration.prepare.ts runs and an upgrade never writes; then point globalSetup at './jest.integration.prepare.ts'`,
      ]
    : []),
  ...(input.additions.globalTeardown
    ? [
        `globalTeardown '${input.additions.globalTeardown}' would be replaced by the autoprune teardown, and that cleanup would stop. jest runs one globalTeardown, and it is the practice's: move the cleanup into an afterAll in the suites that need it, then drop globalTeardown from this file`,
      ]
    : []),
  ...(input.additions.ignorePatterns.length
    ? [
        `testPathIgnorePatterns entries would drop, so the suites they skip would run again: ${input.additions.ignorePatterns.join(', ')}. move them into jest.integration.excludes.ts (default-export the array), which the template spreads and an upgrade never writes`,
      ]
    : []),
  ...(input.additions.configKeys.length
    ? [
        `config keys no template sets would drop: ${input.additions.configKeys.join(', ')}. jest reads each per suite too, so set it in the suites that need it (e.g. jest.setTimeout at the top of the test file for testTimeout), then drop it from this file`,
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
