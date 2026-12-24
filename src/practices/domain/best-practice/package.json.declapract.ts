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
 * .what = the runtime version a key below its floor is raised to
 * .why  = a devDependencies twin at or above the floor carries its version over, so it is not lost
 */
const getOneVersionRaised = (input: {
  key: string;
  packageJSON: Record<string, any>;
}): string => {
  const floor = DEPENDENCY_FLOORS[input.key]!;
  const twinVersion: string | undefined =
    input.packageJSON.devDependencies?.[input.key];
  if (twinVersion && !isVersionBelowFloor({ version: twinVersion, floor }))
    return twinVersion;
  return floor;
};

/**
 * .what = `dependencies` with each key below its floor raised, sorted as npm writes it
 * .why  = the sort uses the 'en' locale, as npm does, so every host writes one order. where no
 *         floor rises (only a devDep twin drops), `dependencies` is returned as found, never resorted
 */
const asDependenciesRaised = (input: {
  packageJSON: Record<string, any>;
  keysBelow: string[];
}): Record<string, string> => {
  if (!input.keysBelow.length) return input.packageJSON.dependencies;
  const raised: Record<string, string> = Object.fromEntries(
    Array.from(input.keysBelow, (key) => [
      key,
      getOneVersionRaised({ key, packageJSON: input.packageJSON }),
    ]),
  );
  const merged: Record<string, string> = {
    ...input.packageJSON.dependencies,
    ...raised,
  };
  return Object.fromEntries(
    Object.entries(merged).sort(([a], [b]) => a.localeCompare(b, 'en')),
  );
};

/**
 * .what = `devDependencies` with each promoted key dropped, every other key in its place
 * .why  = [#825] the runtime entry is the one that ships; a devDep twin is a stale shadow
 */
const asDevDependenciesWithoutTwins = (input: {
  packageJSON: Record<string, any>;
}): Record<string, string> => {
  const devDependencies: Record<string, string> =
    input.packageJSON.devDependencies ?? {};
  return Object.fromEntries(
    Object.entries(devDependencies).filter(
      ([key]) => !KEYS_PROMOTED.includes(key),
    ),
  );
};

/**
 * .what = the package.json with `devDependencies` dropped where it declares no dep
 * .why  = a section emptied by the twin drop is noise; every other key keeps its place
 */
const asPackageJSONWithoutEmptyDevDependencies = (input: {
  packageJSON: Record<string, any>;
}): Record<string, any> =>
  Object.fromEntries(
    Object.entries(input.packageJSON).filter(
      ([key, value]) =>
        key !== 'devDependencies' || Object.keys(value).length > 0,
    ),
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

  // raise each key below its floor, and drop each promoted key from its devDependencies twin
  const dependencies = asDependenciesRaised({ packageJSON, keysBelow });
  const devDependencies = asDevDependenciesWithoutTwins({ packageJSON });

  // each key keeps its place; `dependencies` is added at the end when it was absent
  const updated = asPackageJSONWithoutEmptyDevDependencies({
    packageJSON: { ...packageJSON, dependencies, devDependencies },
  });
  const suffix = contents.endsWith('\n') ? '\n' : '';
  return { contents: `${JSON.stringify(updated, null, 2)}${suffix}` };
};
