import type { FileCheckFunction, FileFixFunction } from 'declapract';

/**
 * .what = the retired `DomainValueObject` class name, whole-word
 * .why  = #848.7: `domain-objects` renamed `DomainValueObject` to `DomainLiteral`, so a file that still
 *         names the old class fails tsc after the bump. rename every import and usage.
 */
const RETIRED_NAME = /\bDomainValueObject\b/g;

const check: FileCheckFunction = (contents) => {
  if (contents && new RegExp(RETIRED_NAME).test(contents)) return; // bad practice detected
  throw new Error('does not match bad practice');
};

const fix: FileFixFunction = (contents) => {
  if (!contents) return { contents };
  return { contents: contents.replace(RETIRED_NAME, 'DomainLiteral') };
};

/**
 * .what = the check and fix that rename `DomainValueObject` to `DomainLiteral`
 * .why  = one util serves both the `.ts` and `.tsx` globs, since a declaration cannot import a
 *         glob-named peer: `declapract compile` renames `*` to `<star>` in paths, not in imports
 */
export const genDomainValueObjectNameDeclaration = (): {
  check: FileCheckFunction;
  fix: FileFixFunction;
} => ({ check, fix });
