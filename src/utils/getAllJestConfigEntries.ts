import ts from '@typescript/typescript6';

/**
 * .what = the value of one jest config entry, as plain data: a string literal's value, an array
 *         literal's entries, an empty value (`null`, `undefined`), or any other expression as written
 */
export type JestConfigValue =
  | { kind: 'string'; value: string }
  | { kind: 'array'; entries: JestConfigValue[] }
  | { kind: 'empty' }
  | { kind: 'expression'; text: string };

/**
 * .what = one top-level entry of a jest config object: its key, and its value
 * .note = a spread (`...base`) keys as written, and a shorthand (`globalSetup,`) reads as the
 *         expression it names, since neither value can be read
 */
export interface JestConfigEntry {
  key: string;
  value: JestConfigValue;
}

/**
 * .what = an expression with each `as`, `satisfies`, and paren wrapper peeled
 */
const asExpressionUnwrapped = (input: {
  expression: ts.Expression;
}): ts.Expression => {
  const { expression } = input;
  if (
    ts.isAsExpression(expression) ||
    ts.isSatisfiesExpression(expression) ||
    ts.isParenthesizedExpression(expression)
  )
    return asExpressionUnwrapped({ expression: expression.expression });
  return expression;
};

/**
 * .what = one expression as a plain-data jest config value
 */
const asJestConfigValue = (input: {
  expression: ts.Expression;
  source: ts.SourceFile;
}): JestConfigValue => {
  const expression = asExpressionUnwrapped({ expression: input.expression });
  if (
    ts.isStringLiteral(expression) ||
    ts.isNoSubstitutionTemplateLiteral(expression)
  )
    return { kind: 'string', value: expression.text };
  if (expression.kind === ts.SyntaxKind.NullKeyword) return { kind: 'empty' };
  if (ts.isIdentifier(expression) && expression.text === 'undefined')
    return { kind: 'empty' };
  if (ts.isArrayLiteralExpression(expression))
    return {
      kind: 'array',
      entries: Array.from(expression.elements, (element) =>
        asJestConfigValue({ expression: element, source: input.source }),
      ),
    };
  return { kind: 'expression', text: expression.getText(input.source) };
};

/**
 * .what = one object literal member as a jest config entry
 */
const asJestConfigEntry = (input: {
  member: ts.ObjectLiteralElementLike;
  source: ts.SourceFile;
}): JestConfigEntry => {
  const { member, source } = input;
  if (ts.isPropertyAssignment(member))
    return {
      key:
        ts.isIdentifier(member.name) || ts.isStringLiteral(member.name)
          ? member.name.text
          : member.name.getText(source),
      value: asJestConfigValue({ expression: member.initializer, source }),
    };
  if (ts.isShorthandPropertyAssignment(member))
    return {
      key: member.name.text,
      value: { kind: 'expression', text: member.name.text },
    };
  if (ts.isSpreadAssignment(member))
    return {
      key: member.getText(source),
      value: { kind: 'expression', text: member.getText(source) },
    };
  // a method or accessor: its key, its body as written
  return {
    key: member.name?.getText(source) ?? member.getText(source),
    value: { kind: 'expression', text: member.getText(source) },
  };
};

/**
 * .what = the expression one top-level statement offers as the config: a `const config = …`
 *         initializer, or an `export default …` value
 */
const getAllConfigCandidates = (input: {
  statement: ts.Statement;
}): ts.Expression[] => {
  const { statement } = input;
  if (ts.isExportAssignment(statement))
    return [asExpressionUnwrapped({ expression: statement.expression })];
  if (!ts.isVariableStatement(statement)) return [];
  return statement.declarationList.declarations.flatMap((declaration) =>
    ts.isIdentifier(declaration.name) &&
    declaration.name.text === 'config' &&
    declaration.initializer
      ? [asExpressionUnwrapped({ expression: declaration.initializer })]
      : [],
  );
};

/**
 * .what = the object literal a jest config file declares: its top-level `config` const, else its
 *         default export
 */
const getOneConfigObjectLiteral = (input: {
  source: ts.SourceFile;
}): ts.ObjectLiteralExpression | null => {
  const candidates = input.source.statements.flatMap((statement) =>
    getAllConfigCandidates({ statement }),
  );
  const initializer = candidates.find((candidate) =>
    ts.isObjectLiteralExpression(candidate),
  );
  return initializer && ts.isObjectLiteralExpression(initializer)
    ? initializer
    : null;
};

/**
 * .what = the top-level entries of the object a jest config file assigns to `config`, read through
 *         the typescript parser
 * .why  = the repo-addition guard reads keys, a pattern list, and hook files from a config a human
 *         edits; a parser reads comments, quotes, nests, and line breaks as typescript does, where a
 *         text scan cut short on any of them and read a partial list as complete
 * .note = null when the file has no `const config = { … }` or `export default { … }` object literal,
 *         so the caller reads the config as unreadable, never as empty
 */
export const getAllJestConfigEntries = (input: {
  contents: string;
}): JestConfigEntry[] | null => {
  const source = ts.createSourceFile(
    'jest.config.ts',
    input.contents,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const config = getOneConfigObjectLiteral({ source });
  if (!config) return null;
  return Array.from(config.properties, (member) =>
    asJestConfigEntry({ member, source }),
  );
};
