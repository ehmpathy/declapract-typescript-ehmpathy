import type { FileCheckFunction, FileFixFunction } from 'declapract';

/**
 * .what = the symbols `simple-type-guards` exported, that `type-fns@1.21.2` exports under the same name
 * .why  = #848.2: the package.json half of this practice drops the dep, so each import of it must
 *         move to `type-fns`, or the file fails tsc with TS2307
 */
const TYPE_FNS_TWINS = ['isPresent', 'createIsOfEnum', 'HasMetadata'];

const SPECIFIER_PATTERN = /(['"])simple-type-guards\1/;

/**
 * .what = a named import or re-export clause that reads from `simple-type-guards`
 * .note = group 1 = the clause body (the names between the braces)
 */
const NAMED_CLAUSE_PATTERN =
  /\b(?:import|export)(?:\s+type)?\s*\{([^}]*)\}\s*from\s*(['"])simple-type-guards\2/g;

const check: FileCheckFunction = (contents) => {
  if (contents && SPECIFIER_PATTERN.test(contents)) return; // bad practice detected
  throw new Error('does not match bad practice');
};

/**
 * .what = moves each named import of `simple-type-guards` onto `type-fns`
 * .why  = a symbol with no `type-fns` twin cannot be moved by rote, so the fix refuses, and the file
 *         is left as it was: a throw writes naught
 */
const fix: FileFixFunction = (contents, context) => {
  if (!contents) return { contents };
  const file = context?.relativeFilePath ?? 'unknown file';

  // refuse on the first symbol that has no twin, before any byte is rewritten
  for (const clause of contents.matchAll(NAMED_CLAUSE_PATTERN)) {
    const symbols = (clause[1] ?? '').split(',').flatMap((part) => {
      const name = part
        .trim()
        .replace(/^type\s+/, '')
        .split(/\s+as\s+/)[0]!
        .trim();
      return name ? [name] : [];
    });
    const orphan = symbols.find((symbol) => !TYPE_FNS_TWINS.includes(symbol));
    if (orphan)
      throw new Error(
        `✋ ConstraintError: no type-fns twin for ${orphan} (in ${file})`,
      );
  }

  const moved = contents.replace(NAMED_CLAUSE_PATTERN, (statement) =>
    statement.replace(SPECIFIER_PATTERN, "'type-fns'"),
  );

  // a default, namespace, require, or dynamic form has no named symbol to pair: refuse it too
  if (SPECIFIER_PATTERN.test(moved))
    throw new Error(
      `✋ ConstraintError: no type-fns twin for a non-named import of simple-type-guards (in ${file})`,
    );

  return { contents: moved };
};

/**
 * .what = the check and fix that move a `simple-type-guards` import onto `type-fns`
 * .why  = one util serves both the `.ts` and `.tsx` globs, since a declaration cannot import a
 *         glob-named peer: `declapract compile` renames `*` to `<star>` in paths, not in imports
 */
export const genSimpleTypeGuardsImportDeclaration = (): {
  check: FileCheckFunction;
  fix: FileFixFunction;
} => ({ check, fix });
