import type { FileCheckFunction, FileFixFunction } from 'declapract';
import { ConstraintError } from 'helpful-errors';

import { asPackageJSON } from '../../../utils/asPackageJSON';
import { isVersionBelowFloor } from '../../../utils/isVersionBelowFloor';

const PRACTICE = 'domain';

/**
 * .what = the runtime dependencies the practice declares, with their floors
 * .note = the neighbor `package.json` template lists the same floors; a parity test in
 *         `domain/package.json.declapract.test.ts` fails when the two drift
 */
export const DEPENDENCY_FLOORS: Record<string, string> = {
  'domain-objects': '0.34.0',
  'type-fns': '1.21.4',
};

/**
 * .what = the dependencies the practice sets in `dependencies`, and so drops from `devDependencies`
 * .why  = [#825] a consumer that used `type-fns` as a devDep ended with two entries at skewed
 *         versions after the fix set the runtime one. depcheck stays green, so no gate flagged it
 */
const KEYS_PROMOTED = Object.keys(DEPENDENCY_FLOORS);

/**
 * .what = the promoted keys a package.json undercuts, or lacks, in `dependencies`
 */
const getAllDependenciesBelowFloor = (input: {
  packageJSON: Record<string, any>;
}): string[] =>
  KEYS_PROMOTED.filter((key) => {
    const version: string | undefined = input.packageJSON.dependencies?.[key];
    return (
      !version ||
      isVersionBelowFloor({ version, floor: DEPENDENCY_FLOORS[key]! })
    );
  });

/**
 * .what = the promoted keys that also sit in `devDependencies`
 */
const getAllDevTwins = (input: {
  packageJSON: Record<string, any>;
}): string[] =>
  KEYS_PROMOTED.filter(
    (key) => input.packageJSON.devDependencies?.[key] !== undefined,
  );

/**
 * .what = the runtime floors for `domain-objects` and `type-fns`, with no twin in `devDependencies`
 * .note = best-practice semantics: throw = violated; return = followed
 */
export const check: FileCheckFunction = (contents) => {
  if (!contents) return;
  const packageJSON = asPackageJSON({ contents }, { practice: PRACTICE });

  const keysBelow = getAllDependenciesBelowFloor({ packageJSON });
  if (keysBelow.length)
    throw new ConstraintError(
      `[${PRACTICE}] dependencies must declare ${keysBelow.join(', ')} at or above the floor — run \`declapract apply\` to set them`,
      { keysBelow, floors: DEPENDENCY_FLOORS },
    );

  const keysTwin = getAllDevTwins({ packageJSON });
  if (keysTwin.length)
    throw new ConstraintError(
      `[${PRACTICE}] ${keysTwin.join(', ')} sits in both dependencies and devDependencies — run \`declapract apply\` to drop the devDependencies twin`,
      { keysTwin },
    );
};

/**
 * .what = raise or add the runtime floors, and drop the same keys from `devDependencies`
 * .why  = [#825] the runtime entry is the one that ships; a devDependencies twin at a skewed version
 *         is a stale shadow. a higher adopter version is kept. every other key is kept
 * .note = a fixed point: its output passes the check, so a second pass changes zero bytes
 */
export const fix: FileFixFunction = (contents) => {
  if (!contents) return { contents };
  const packageJSON = asPackageJSON({ contents }, { practice: PRACTICE });

  const keysBelow = getAllDependenciesBelowFloor({ packageJSON });
  const keysTwin = getAllDevTwins({ packageJSON });
  if (!keysBelow.length && !keysTwin.length) return { contents };

  // a twin at or above the floor carries its version over to the runtime entry, so it is not lost
  const dependencies: Record<string, string> = { ...packageJSON.dependencies };
  for (const key of keysBelow) {
    const floor = DEPENDENCY_FLOORS[key]!;
    const twinVersion: string | undefined = packageJSON.devDependencies?.[key];
    dependencies[key] =
      twinVersion && !isVersionBelowFloor({ version: twinVersion, floor })
        ? twinVersion
        : floor;
  }

  const devDependencies: Record<string, string> = {
    ...packageJSON.devDependencies,
  };
  for (const key of KEYS_PROMOTED) delete devDependencies[key];

  // each key keeps its place; `dependencies` is added at the end when it was absent
  const updated: Record<string, any> = { ...packageJSON };
  updated.dependencies = Object.fromEntries(
    Object.entries(dependencies).sort(([a], [b]) => a.localeCompare(b)),
  );
  // the section stays only where it still declares a dep
  if (Object.keys(devDependencies).length)
    updated.devDependencies = devDependencies;
  else delete updated.devDependencies;
  const suffix = contents.endsWith('\n') ? '\n' : '';
  return { contents: `${JSON.stringify(updated, null, 2)}${suffix}` };
};
