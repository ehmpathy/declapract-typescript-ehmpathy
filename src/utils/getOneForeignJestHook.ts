import { getAllJestConfigEntries } from './getAllJestConfigEntries';

/**
 * .what = the file a repo's jest config points one hook key at (`globalSetup`, `globalTeardown`),
 *         when it is not one the practice owns
 * .why  = jest allows ONE file per hook, and the template sets each; a repo's own file would be
 *         replaced in silence on upgrade. returns null when the config is absent, sets no such key,
 *         sets it empty, or names an owned file. a value that is no string literal (a call such as
 *         `path.join(…)`, a shorthand variable) is returned as written: its target cannot be read,
 *         so it is treated as the repo's own, never dropped
 * .note = a config with no readable object is named by `getAllForeignConfigKeys`, so it reads null here
 */
export const getOneForeignJestHook = (input: {
  contents: string | null;
  key: 'globalSetup' | 'globalTeardown';
  owned: string[];
}): string | null => {
  if (!input.contents) return null;
  const found = getAllJestConfigEntries({ contents: input.contents })?.find(
    (entry) => entry.key === input.key,
  );
  if (!found) return null;

  // a value that is no string literal names a file whose target cannot be read; return it whole
  if (found.value.kind === 'empty') return null;
  if (found.value.kind === 'expression') return found.value.text;
  if (found.value.kind === 'array') return `[…]`;

  // an empty value names no file, so no repo hook is lost
  const value = found.value.value;
  if (!value) return null;
  if (input.owned.includes(value.replace(/^\.\//, ''))) return null;
  return value;
};
