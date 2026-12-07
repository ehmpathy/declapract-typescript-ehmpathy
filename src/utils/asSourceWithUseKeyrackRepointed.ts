import { posix } from 'node:path';

import ts from '@typescript/typescript6';

import { isUseKeyrackOutsideSrcInfra } from './isUseKeyrackOutsideSrcInfra';

/**
 * .what = the `@/src/` and `@src/` aliases, each a root at `src/`
 * .note = `@src/` is the legacy alias; a peer practice repoints it to `@/src/`, so this keeps
 *         whichever the file wrote and leaves that repoint to its owner
 */
const SRC_ALIAS_PREFIXES = ['@/src/', '@src/'] as const;

/**
 * .what = the `jest.*` calls whose first argument is a module specifier
 */
const JEST_MODULE_METHODS = [
  'mock',
  'doMock',
  'unmock',
  'requireActual',
  'requireMock',
  'setMock',
] as const;

/**
 * .what = the js-family extension an esm specifier may carry on a `.ts` module
 * .why  = nodenext source writes `./useKeyrack.js` for `./useKeyrack.ts`; the repoint must read it
 *         as the copy, and keep the extension the file wrote
 */
const JS_EXTENSION = /\.(?:c|m)?js$/;

/**
 * .what = the module specifier a node names, if the node is an import position: an import or export
 *         declaration, an `import x = require(…)`, an import type, `require(…)`, a dynamic
 *         `import(…)`, or a `jest.mock(…)`-kin call
 * .why  = only the parser can tell an import from a comment or a string that names the same path;
 *         an upgrade must rewrite the one and never the other
 */
const asModuleSpecifierOfNode = (input: { node: ts.Node }): ts.StringLiteralLike | null => {
  const { node } = input;

  // `import x = require('…')`
  if (
    ts.isImportEqualsDeclaration(node) &&
    ts.isExternalModuleReference(node.moduleReference) &&
    ts.isStringLiteralLike(node.moduleReference.expression)
  )
    return node.moduleReference.expression;

  // `typeof import('…')` and `import('…').Type`
  if (
    ts.isImportTypeNode(node) &&
    ts.isLiteralTypeNode(node.argument) &&
    ts.isStringLiteralLike(node.argument.literal)
  )
    return node.argument.literal;

  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node))
    return node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier)
      ? node.moduleSpecifier
      : null;
  if (!ts.isCallExpression(node)) return null;
  const argument = node.arguments[0];
  if (!argument || !ts.isStringLiteralLike(argument)) return null;
  const callee = node.expression;
  const isRequire = ts.isIdentifier(callee) && callee.text === 'require';
  const isDynamicImport = callee.kind === ts.SyntaxKind.ImportKeyword;
  const isJestModuleCall =
    ts.isPropertyAccessExpression(callee) &&
    ts.isIdentifier(callee.expression) &&
    callee.expression.text === 'jest' &&
    (JEST_MODULE_METHODS as readonly string[]).includes(callee.name.text);
  return isRequire || isDynamicImport || isJestModuleCall ? argument : null;
};

/**
 * .what = every module specifier in a subtree, in source order
 */
const getAllModuleSpecifiers = (input: {
  node: ts.Node;
  file: ts.SourceFile;
}): ts.StringLiteralLike[] => {
  const own = asModuleSpecifierOfNode({ node: input.node });
  const nested = input.node
    .getChildren(input.file)
    .flatMap((child) => getAllModuleSpecifiers({ node: child, file: input.file }));
  return own ? [own, ...nested] : nested;
};

/**
 * .what = the repo-relative path a specifier names, from the file that imports it; null for a
 *         package specifier
 * .why  = alias and relative specifiers name one file in two shapes; resolved to one repo path,
 *         one predicate decides whether the import names a copy other than the practice copy
 */
const asSpecifierTargetPath = (input: {
  specifier: string;
  relativeFilePath: string;
}): string | null => {
  const specifier = input.specifier.replace(JS_EXTENSION, '');
  const alias = SRC_ALIAS_PREFIXES.find((prefix) => specifier.startsWith(prefix));
  if (alias) return `src/${specifier.slice(alias.length)}`;
  if (!specifier.startsWith('.')) return null;
  return posix.join(posix.dirname(input.relativeFilePath), specifier);
};

/**
 * .what = the specifier that names `src/infra/useKeyrack.prep` from the file, in the form the file
 *         used
 * .why  = an alias import stays an alias import; a relative import stays relative
 */
const asSpecifierOfPracticeCopy = (input: {
  specifier: string;
  relativeFilePath: string;
}): string => {
  const extension = input.specifier.match(JS_EXTENSION)?.[0] ?? '';
  const alias = SRC_ALIAS_PREFIXES.find((prefix) => input.specifier.startsWith(prefix));
  if (alias) return `${alias}infra/useKeyrack.prep${extension}`;
  const relative = posix.relative(
    posix.dirname(input.relativeFilePath),
    'src/infra/useKeyrack.prep',
  );
  return `${relative.startsWith('.') ? relative : `./${relative}`}${extension}`;
};

/**
 * .what = whether a specifier names a `useKeyrack` copy other than the practice copy, from the file
 */
const isSpecifierOfCopyOutsideSrcInfra = (input: {
  specifier: string;
  relativeFilePath: string;
}): boolean => {
  const target = asSpecifierTargetPath(input);
  return target !== null && isUseKeyrackOutsideSrcInfra({ path: target });
};

/**
 * .what = the span inside a specifier's quotes, with the text that repoints it to the practice copy
 */
const asSpanRepointed = (input: {
  literal: ts.StringLiteralLike;
  file: ts.SourceFile;
  relativeFilePath: string;
}): { start: number; end: number; text: string } => ({
  start: input.literal.getStart(input.file) + 1,
  end: input.literal.getEnd() - 1,
  text: asSpecifierOfPracticeCopy({
    specifier: input.literal.text,
    relativeFilePath: input.relativeFilePath,
  }),
});

/**
 * .what = every import of a `useKeyrack` copy other than the practice copy, repointed at
 *         `src/infra/useKeyrack.prep`
 * .why  = the converge removes the copy at `src/.test/` or a hand copy such as `src/utils/`; each
 *         file that imported it must then import the practice copy, or the repo fails `tsc`
 * .note = the parser finds each import position, so a comment or a string that names the same path
 *         is data and is never rewritten. a fixed point: the output names only the practice copy,
 *         so a second call changes naught
 */
export const asSourceWithUseKeyrackRepointed = (input: {
  contents: string;
  relativeFilePath: string;
}): string => {
  const file = ts.createSourceFile(
    'repoint.ts',
    input.contents,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );

  // each import position that names a copy other than the practice copy
  const literals = getAllModuleSpecifiers({ node: file, file }).filter((literal) =>
    isSpecifierOfCopyOutsideSrcInfra({
      specifier: literal.text,
      relativeFilePath: input.relativeFilePath,
    }),
  );
  const spans = Array.from(literals, (literal) =>
    asSpanRepointed({ literal, file, relativeFilePath: input.relativeFilePath }),
  );

  // splice bottom-up, so the earlier offsets stay valid
  return spans
    .sort((a, b) => b.start - a.start)
    .reduce(
      (text, span) => `${text.slice(0, span.start)}${span.text}${text.slice(span.end)}`,
      input.contents,
    );
};
