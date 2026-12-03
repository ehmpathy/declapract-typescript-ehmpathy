import { asCodeWithoutComments } from './asCodeWithoutComments';
import { getAllLiteralEntries } from './getAllLiteralEntries';

/**
 * .what = every top-level key a past jest integration template set on its config, in tests-node and
 *         tests-expo alike
 * .why  = an upgrade from an older template must never read the template's own past keys as the
 *         repo's additions, or every such repo would halt on its first upgrade. walked over the git
 *         history of both templates; a key a template adds later is read from the declared file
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
 * .what = the top-level keys of the object literal a config file assigns to `config`
 * .note = null when no `config = {` object literal is found, since its keys cannot be read; a spread
 *         (`...base`) is returned as written, since the keys it brings cannot be read either
 */
const getAllConfigKeys = (input: { code: string }): string[] | null => {
  const found = input.code.match(/\bconst\s+config\b[^=]*=\s*/);
  if (!found || found.index === undefined) return null;
  const entries = getAllLiteralEntries({
    code: input.code,
    openAt: found.index + found[0].length,
  });
  if (!entries) return null;
  return Array.from(entries, (entry) => {
    const key = entry.match(/^['"]?([A-Za-z_$][\w$]*)['"]?\s*[:(,]?/);
    if (entry.startsWith('...') || !key) return entry;
    return key[1] ?? entry;
  });
};

/**
 * .what = the top-level keys a repo added to its jest integration config, which no template carries
 * .why  = the template is rewritten whole on upgrade, so a repo's own `testTimeout`, `testRetries`,
 *         or `snapshotSerializers` would drop in silence, and its suite would change behavior with no
 *         flag (the #821 #829 #849 class). the halt names each key, so the human moves it
 * .note = a config whose object cannot be read is returned as `config`, never treated as empty
 */
export const getAllForeignConfigKeys = (input: {
  contents: string | null;
  declared: string | null;
}): string[] => {
  if (!input.contents) return [];
  const keys = getAllConfigKeys({
    code: asCodeWithoutComments({ source: input.contents }),
  });
  if (!keys) return ['config'];
  const owned = new Set([
    ...CONFIG_KEYS_SHIPPED_BEFORE,
    ...(getAllConfigKeys({
      code: asCodeWithoutComments({ source: input.declared ?? '' }),
    }) ?? []),
  ]);
  return keys.filter((key) => !owned.has(key));
};
