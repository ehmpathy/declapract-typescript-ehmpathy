import { asCodeWithoutComments } from './asCodeWithoutComments';

/**
 * .what = the file a repo's jest config points one hook key at (`globalSetup`, `globalTeardown`),
 *         when it is not one the practice owns
 * .why  = jest allows ONE file per hook, and the template sets each; a repo's own file would be
 *         replaced in silence on upgrade. returns null when the config is absent, sets no such key,
 *         sets it empty, or names an owned file. a value that is no string literal (a call such as
 *         `path.join(…)`, a shorthand variable) is returned as written: its target cannot be read,
 *         so it is treated as the repo's own, never dropped
 */
export const getOneForeignJestHook = (input: {
  contents: string | null;
  key: 'globalSetup' | 'globalTeardown';
  owned: string[];
}): string | null => {
  if (!input.contents) return null;

  // drop comments first, so a commented-out line is never read as the live one
  const code = asCodeWithoutComments({ source: input.contents });

  // a shorthand `key,` names a variable whose value cannot be read; it is the repo's own
  if (new RegExp(`\\b${input.key}\\s*[,}]`).test(code)) return input.key;

  // `\s*` spans a newline, so a value a formatter broke onto the next line is read too
  const found = code.match(new RegExp(`\\b${input.key}\\s*:\\s*([^\\n]*)`));
  if (!found) return null;
  const remainder = (found[1] ?? '').trim();

  // a value that is no string literal names a file whose target cannot be read; return it whole
  const literal = remainder.match(/^(['"`])(.*?)\1/);
  if (!literal) {
    const expression = remainder.replace(/,\s*$/, '').trim();
    return ['', 'undefined', 'null'].includes(expression) ? null : expression;
  }

  // an empty value names no file, so no repo hook is lost
  const value = literal[2] ?? '';
  if (!value) return null;
  if (input.owned.includes(value.replace(/^\.\//, ''))) return null;
  return value;
};
