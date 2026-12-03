/**
 * .what = a module specifier as code writes it: an import or export `from`, a side-effect or dynamic
 *         `import`, a `require`, or a jest module call (`jest.mock`, `jest.requireActual`, and kin).
 *         group 1 is the lead, group 2 the quote, group 3 the specifier text
 * .why  = each source fixer reads the same specifiers, so a fix rewrites no string outside one
 *         (an `export const OUT = '../out'` or a `fetch('/api/data/users')` stays as written)
 */
const MODULE_SPECIFIER =
  /(\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*|\bjest\.(?:mock|unmock|doMock|dontMock|requireActual|requireMock|createMockFromModule)\s*\(\s*)(['"])([^'"\n]*)\2/g;

/**
 * .what = the contents with each module specifier replaced via the given transform, and no other
 *         string touched
 * .note = the transform sees the bare specifier, without its quotes
 */
export const asModuleSpecifiersReplaced = (input: {
  contents: string;
  replace: (input: { specifier: string }) => string;
}): string =>
  input.contents.replace(
    MODULE_SPECIFIER,
    (_match, lead: string, quote: string, specifier: string) =>
      `${lead}${quote}${input.replace({ specifier })}${quote}`,
  );
