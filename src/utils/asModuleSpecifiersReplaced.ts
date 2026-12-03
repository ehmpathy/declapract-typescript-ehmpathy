import { createHash } from 'node:crypto';

import ts from '@typescript/typescript6';

/**
 * .what = the jest module calls whose first argument names a module
 */
const JEST_MODULE_CALLS = new Set([
  'mock',
  'unmock',
  'doMock',
  'dontMock',
  'requireActual',
  'requireMock',
  'createMockFromModule',
]);

/**
 * .what = the parse kind for a source file, or null when the file is no source
 * .note = the compiler api names this enum `ScriptKind`; the name is theirs
 */
const asParseKind = (input: {
  relativeFilePath: string;
}): ts.ScriptKind | null => {
  if (/\.(tsx|jsx)$/.test(input.relativeFilePath)) return ts.ScriptKind.TSX;
  if (/\.(ts|mts|cts)$/.test(input.relativeFilePath)) return ts.ScriptKind.TS;
  if (/\.(js|mjs|cjs)$/.test(input.relativeFilePath)) return ts.ScriptKind.JS;
  return null;
};

/**
 * .what = the string literal a node names a module by, if it is one of the module forms
 * .note = the forms: an import or export `from`, an `import x = require(…)`, a `require(…)`, a
 *         dynamic `import(…)`, a `jest.mock(…)` and kin, an `import('…')` type, and a
 *         `declare module '…'`
 */
const getOneModuleSpecifierNode = (input: {
  node: ts.Node;
}): ts.StringLiteralLike | null => {
  const { node } = input;
  if (
    (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
    node.moduleSpecifier &&
    ts.isStringLiteral(node.moduleSpecifier)
  )
    return node.moduleSpecifier;
  if (
    ts.isExternalModuleReference(node) &&
    ts.isStringLiteral(node.expression)
  )
    return node.expression;
  if (
    ts.isImportTypeNode(node) &&
    ts.isLiteralTypeNode(node.argument) &&
    ts.isStringLiteral(node.argument.literal)
  )
    return node.argument.literal;
  if (ts.isModuleDeclaration(node) && ts.isStringLiteral(node.name))
    return node.name;
  if (!ts.isCallExpression(node)) return null;

  // a call names a module by its first argument, when the callee is a module call
  const [first] = node.arguments;
  if (!first || !ts.isStringLiteralLike(first)) return null;
  const callee = node.expression;
  const isRequire = ts.isIdentifier(callee) && callee.text === 'require';
  const isImport = callee.kind === ts.SyntaxKind.ImportKeyword;
  const isJestModuleCall =
    ts.isPropertyAccessExpression(callee) &&
    ts.isIdentifier(callee.expression) &&
    callee.expression.text === 'jest' &&
    JEST_MODULE_CALLS.has(callee.name.text);
  return isRequire || isImport || isJestModuleCall ? first : null;
};

/**
 * .what = every module specifier literal in a source file, in source order
 */
const getAllModuleSpecifierNodes = (input: {
  source: ts.SourceFile;
}): ts.StringLiteralLike[] => {
  const found: ts.StringLiteralLike[] = [];
  const visit = (node: ts.Node): void => {
    const specifier = getOneModuleSpecifierNode({ node });
    if (specifier) found.push(specifier); // .note = deliberate mutation, local to this walk
    ts.forEachChild(node, visit);
  };
  visit(input.source);
  return found;
};

/**
 * .what = the span and text of each module specifier in a source, inside its quotes
 */
type SpecifierSpan = Readonly<{ start: number; end: number; text: string }>;

/**
 * .what = the specifier spans of each recent source, keyed by path and a hash of its contents
 * .why  = several declarations read every source file, each in check and fix; the parse is the
 *         cost, so one parse per distinct file serves them all
 * .note = deliberate mutation, local to this module: a bounded cache, oldest entry dropped first.
 *         each entry is frozen and typed readonly, so no caller can alter what the next one reads
 */
const SPANS_RECENT = new Map<string, readonly SpecifierSpan[]>();
const SPANS_RECENT_LIMIT = 64;

/**
 * .what = every module specifier span in a source, parsed once per distinct path and contents
 */
const getAllSpecifierSpans = (input: {
  contents: string;
  relativeFilePath: string;
  kind: ts.ScriptKind;
}): readonly SpecifierSpan[] => {
  const hash = createHash('sha256').update(input.contents).digest('hex');
  const key = `${input.relativeFilePath}\u0000${hash}`;
  const found = SPANS_RECENT.get(key);
  if (found) return found;
  const source = ts.createSourceFile(
    input.relativeFilePath,
    input.contents,
    ts.ScriptTarget.Latest,
    true,
    input.kind,
  );
  const spans = Object.freeze(
    getAllModuleSpecifierNodes({ source }).flatMap((node) => [
      Object.freeze({
        start: node.getStart(source) + 1,
        end: node.getEnd() - 1,
        text: node.text,
      }),
    ]),
  );
  if (SPANS_RECENT.size >= SPANS_RECENT_LIMIT) {
    const oldest = SPANS_RECENT.keys().next().value;
    if (oldest !== undefined) SPANS_RECENT.delete(oldest);
  }
  SPANS_RECENT.set(key, spans);
  return spans;
};

/**
 * .what = the contents with each module specifier replaced via the given transform, and no other
 *         string touched
 * .why  = each source fixer reads the same specifiers, through the typescript parser, so a fix
 *         rewrites no string outside a module form: a comment, a template literal, or a fixture
 *         string with `from '../x'` as text stays as written
 * .note = the transform sees the bare specifier, without its quotes. a file that is no source (a
 *         json, a markdown) is returned as found
 */
export const asModuleSpecifiersReplaced = (input: {
  contents: string;
  relativeFilePath: string;
  replace: (input: { specifier: string }) => string;
}): string => {
  const kind = asParseKind({ relativeFilePath: input.relativeFilePath });
  if (kind === null) return input.contents;
  const spans = getAllSpecifierSpans({
    contents: input.contents,
    relativeFilePath: input.relativeFilePath,
    kind,
  });

  // splice from the end, so each earlier offset stays true
  const splices = spans
    .flatMap((span) => {
      const replaced = input.replace({ specifier: span.text });
      if (replaced === span.text) return [];
      return [{ start: span.start, end: span.end, text: replaced }];
    })
    .sort((a, b) => b.start - a.start);
  return splices.reduce(
    (contents, splice) =>
      `${contents.slice(0, splice.start)}${splice.text}${contents.slice(splice.end)}`,
    input.contents,
  );
};
