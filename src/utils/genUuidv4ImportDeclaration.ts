import type { FileCheckFunction, FileFixFunction } from 'declapract';

// pattern to detect uuidv4 imports
const UUIDV4_IMPORT_PATTERN = /from\s+['"]uuidv4['"]/;

const check: FileCheckFunction = (contents) => {
  if (!contents) throw new Error('no contents');

  // check if file imports from uuidv4
  if (UUIDV4_IMPORT_PATTERN.test(contents)) return; // matches bad practice

  throw new Error('does not match bad practice');
};

const fix: FileFixFunction = (contents) => {
  if (!contents) return { contents };

  // replace uuidv4 import with uuid-fns, alias getUuid as uuid to minimize code changes
  const fixed = contents
    // handle: import { uuid } from 'uuidv4' → import { getUuid as uuid } from 'uuid-fns'
    .replace(
      /import\s*\{\s*uuid\s*\}\s*from\s*['"]uuidv4['"]/g,
      "import { getUuid as uuid } from 'uuid-fns'",
    )
    // handle: import { uuid as X } from 'uuidv4' → import { getUuid as X } from 'uuid-fns'
    .replace(
      /import\s*\{\s*uuid\s+as\s+(\w+)\s*\}\s*from\s*['"]uuidv4['"]/g,
      "import { getUuid as $1 } from 'uuid-fns'",
    )
    // handle other uuidv4 imports (e.g., default import)
    .replace(/from\s*['"]uuidv4['"]/g, "from 'uuid-fns'");

  return { contents: fixed };
};

/**
 * .what = the check and fix that move a `uuidv4` import onto `uuid-fns`
 * .why  = uuidv4 is deprecated; uuid-fns provides the same function under another export name.
 *         one util serves both the `.ts` and `.tsx` globs, since a declaration cannot import a
 *         glob-named peer: `declapract compile` renames `*` to `<star>` in paths, not in imports
 */
export const genUuidv4ImportDeclaration = (): {
  check: FileCheckFunction;
  fix: FileFixFunction;
} => ({ check, fix });
