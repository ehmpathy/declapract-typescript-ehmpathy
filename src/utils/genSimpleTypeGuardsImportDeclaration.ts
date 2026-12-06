import type { FileCheckFunction, FileFixFunction } from 'declapract';

/**
 * .what = the symbols `simple-type-guards` exported, that `type-fns` exports under the same name
 *         since 1.21.2, so at the domain practice's floor (1.21.4) too
 * .why  = #848.2: the package.json half of this practice drops the dep, so each import of it must
 *         move to `type-fns`, or the file fails tsc with TS2307
 * .note = `genSimpleTypeGuardsImportDeclaration.test.ts` reads each twin off the installed `type-fns`,
 *         so a twin it drops goes red here, never in a consumer's tsc
 */
export const TYPE_FNS_TWINS = ['isPresent', 'createIsOfEnum', 'HasMetadata'];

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
 * .what = the exported names a named import clause reads, with `type` and `as` aliases stripped
 * .note = `{ type HasMetadata as Meta, isPresent }` → `['HasMetadata', 'isPresent']`
 */
const getAllClauseSymbols = (input: { clauseBody: string }): string[] =>
  input.clauseBody.split(',').flatMap((part) => {
    const [nameRaw = ''] = part
      .trim()
      .replace(/^type\s+/, '')
      .split(/\s+as\s+/);
    const name = nameRaw.trim();
    return name ? [name] : [];
  });

/**
 * .what = whether every named import of `simple-type-guards` in a file has a `type-fns` twin
 */
const isEveryImportTwinned = (input: { contents: string }): boolean =>
  [...input.contents.matchAll(NAMED_CLAUSE_PATTERN)].every((clause) =>
    getAllClauseSymbols({ clauseBody: clause[1] ?? '' }).every((symbol) =>
      TYPE_FNS_TWINS.includes(symbol),
    ),
  );

/**
 * .what = moves each named import of `simple-type-guards` onto `type-fns`
 * .why  = a symbol with no `type-fns` twin, or a default, namespace, require, or dynamic form, cannot
 *         be moved by rote. the fix then returns the file as found, so declapract plans it as
 *         FIX_MANUAL and a human moves it. a throw here would be worse: declapract calls the fix in
 *         the same try as the check, so a throw grades the file PASS and drops it from the plan
 */
const fix: FileFixFunction = (contents) => {
  if (!contents) return { contents };
  if (!isEveryImportTwinned({ contents })) return { contents };

  const moved = contents.replace(NAMED_CLAUSE_PATTERN, (statement) =>
    statement.replace(SPECIFIER_PATTERN, "'type-fns'"),
  );

  // a form with no named symbol to pair is left for a human, the whole file as found
  if (SPECIFIER_PATTERN.test(moved)) return { contents };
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
