import { asCodeWithoutComments } from './asCodeWithoutComments';
import { getAllLiteralEntries } from './getAllLiteralEntries';

/**
 * .what = the testPathIgnorePatterns entries a past template shipped, which a repo carries as its own
 * .why  = an upgrade from an older template must never read the template's own past entries as the
 *         repo's additions, or every such repo would halt on its first upgrade
 * .note = compared by value, so a repo that quotes `"/node_modules/"` reads as the template's own too
 */
const IGNORE_PATTERNS_SHIPPED_BEFORE = ['/node_modules/', '/.agent/'];

/**
 * .what = an entry's value where it is a plain string literal, else its source text as written
 * .why  = `'/x/'` and `"/x/"` name one pattern; a template literal with `${…}` or an expression is
 *         compared as written, since its value is only known at runtime
 */
const asIgnorePatternValue = (input: { entry: string }): string => {
  const literal = input.entry.match(/^(['"`])([\s\S]*)\1$/);
  if (!literal) return input.entry;
  const [, quote = '', body = ''] = literal;
  if (quote === '`' && body.includes('${')) return input.entry;
  return body.replace(/\\(.)/g, '$1');
};

/**
 * .what = the entries of the array literal a config sets `testPathIgnorePatterns` to, as source text
 * .note = undefined when the key is absent; null when its value is no array literal (a variable, a
 *         call), since its entries cannot be read
 */
const getAllIgnorePatternEntries = (input: {
  code: string;
}): string[] | null | undefined => {
  const found = input.code.match(/\btestPathIgnorePatterns\s*:\s*/);
  if (!found || found.index === undefined) return undefined;
  const openAt = found.index + found[0].length;
  if (input.code[openAt] !== '[') return null;
  return getAllLiteralEntries({ code: input.code, openAt });
};

/**
 * .what = the testPathIgnorePatterns entries a repo added to its integration config, which the
 *         template does not carry
 * .why  = the template is rewritten whole on upgrade, so an added entry would drop in silence and the
 *         suite it kept out of ci would run, and go red (#829 #849). the seam that keeps it is
 *         `jest.integration.excludes.ts`, which the template spreads and the practice never writes
 * .note = a value that is no array literal cannot be read, so it is returned whole as foreign, never
 *         treated as empty
 */
export const getAllForeignIgnorePatterns = (input: {
  contents: string | null;
  declared: string | null;
}): string[] => {
  if (!input.contents) return [];
  const entries = getAllIgnorePatternEntries({
    code: asCodeWithoutComments({ source: input.contents }),
  });
  if (entries === undefined) return [];
  if (entries === null) return ['testPathIgnorePatterns'];

  const owned = new Set([
    ...IGNORE_PATTERNS_SHIPPED_BEFORE,
    ...Array.from(
      getAllIgnorePatternEntries({
        code: asCodeWithoutComments({ source: input.declared ?? '' }),
      }) ?? [],
      (entry) => asIgnorePatternValue({ entry }),
    ),
  ]);
  return entries.filter(
    (entry) => !owned.has(asIgnorePatternValue({ entry })),
  );
};
