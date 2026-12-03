// a string literal (single, double, or template quote), else a line or block comment. group 1 is the
// literal, so a replace with `$1` keeps every literal whole and drops every comment
const STRING_OR_COMMENT =
  /('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)|\/\/[^\n]*|\/\*[\s\S]*?\*\//g;

/**
 * .what = typescript or javascript source with its comments dropped and its string literals kept
 * .why  = a check that reads a config by text must never read a commented-out line as the live one,
 *         and must never cut a string at a `//` inside it (a url, a path)
 * .note = a template literal's `${…}` body is kept as written, comments in it included
 */
export const asCodeWithoutComments = (input: { source: string }): string =>
  input.source.replace(STRING_OR_COMMENT, (_match, literal: string | undefined) => literal ?? '');
