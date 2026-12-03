import { getAllJestConfigEntries } from './getAllJestConfigEntries';

/**
 * .what = every top-level key a past jest integration template set on its config, in tests-node and
 *         tests-expo alike
 * .why  = an upgrade from an older template must never read the template's own past keys as the
 *         repo's additions, or every such repo would halt on its first upgrade. walked over the git
 *         history of both templates; a key a template adds later is read from the declared file
 * .note = `jestIntegrationConfigShippedHistory.parity` reddens when a template ships a key this
 *         list lacks
 */
const CONFIG_KEYS_SHIPPED_BEFORE = [
  'preset',
  'verbose',
  'reporters',
  'testEnvironment',
  'moduleFileExtensions',
  'moduleNameMapper',
  'transform',
  'transformIgnorePatterns',
  'testMatch',
  'testPathIgnorePatterns',
  'modulePathIgnorePatterns',
  'setupFiles',
  'setupFilesAfterEnv',
  'globalSetup',
  'globalTeardown',
  'maxWorkers',
];

/**
 * .what = the top-level keys a repo added to its jest integration config, which no template carries
 * .why  = the template is rewritten whole on upgrade, so a repo's own `testTimeout`, `testRetries`,
 *         or `snapshotSerializers` would drop in silence, and its suite would change behavior with no
 *         flag (the #821 #829 #849 class). the halt names each key, so the human moves it
 * .note = a config whose object cannot be read is returned as `config`, never treated as empty; a
 *         spread (`...base`) is returned as written, since the keys it brings cannot be read either
 */
export const getAllForeignConfigKeys = (input: {
  contents: string | null;
  declared: string | null;
}): string[] => {
  if (!input.contents) return [];
  const entries = getAllJestConfigEntries({ contents: input.contents });
  if (!entries) return ['config'];
  const owned = new Set([
    ...CONFIG_KEYS_SHIPPED_BEFORE,
    ...Array.from(
      getAllJestConfigEntries({ contents: input.declared ?? '' }) ?? [],
      (entry) => entry.key,
    ),
  ]);
  return Array.from(entries, (entry) => entry.key).filter(
    (key) => !owned.has(key),
  );
};
