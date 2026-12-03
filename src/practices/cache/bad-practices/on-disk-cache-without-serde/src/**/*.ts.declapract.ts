import type { FileCheckFunction } from 'declapract';

/**
 * .what = the hint that a file builds an on-disk cache, so its `withSimpleCacheAsync` reads one
 * .why  = an in-memory cache keeps the value as is; only an on-disk cache turns it to a string
 */
const ON_DISK_HINT_PATTERN =
  /['"]simple-on-disk-cache['"]|\bgetCacheDirectory\b/;

/**
 * .what = the open paren of a `withSimpleCacheAsync(...)` call, with an optional type argument
 */
const CALL_PATTERN = /\bwithSimpleCacheAsync\b\s*(?:<[^>()]*>)?\s*\(/g;

/**
 * .what = the text of a call's argument list, from its open paren to its matched close paren
 * .note = a count of parens, blind to string literals: a `(` in a string widens the span read (a
 *         `deserialize` past the call then reads as explicit, a miss); a `)` in a string narrows it
 *         (a `deserialize` past the cut reads as absent, a false flag the adopter clears by hand)
 * .note = deliberate mutation: the depth counter and the cursor live only inside this scan
 */
const asCallArguments = (input: {
  contents: string;
  indexOpen: number;
}): string => {
  let depth = 0;
  for (let index = input.indexOpen; index < input.contents.length; index += 1) {
    const char = input.contents[index];
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (depth === 0) return input.contents.slice(input.indexOpen, index + 1);
  }
  return input.contents.slice(input.indexOpen);
};

/**
 * .what = whether a file calls `withSimpleCacheAsync` with no explicit `deserialize`
 */
const isCallWithoutSerdeDeclared = (input: { contents: string }): boolean =>
  [...input.contents.matchAll(CALL_PATTERN)].some((found) => {
    // a matchAll result always carries its index
    const indexOpen = (found.index ?? 0) + found[0].length - 1;
    const args = asCallArguments({ contents: input.contents, indexOpen });
    return !/\bdeserialize\b/.test(args);
  });

/**
 * .what = flags a src file whose on-disk `withSimpleCacheAsync` declares no explicit serde
 * .why  = [#830] `simple-on-disk-cache` 1.8.1 is string-in, string-out. a `withSimpleCacheAsync` over
 *         it that keeps the no-op default deserializer returns a json string, so callers read
 *         `undefined` fields, and the types do not catch it. the fix cannot know the value shape, so
 *         the practice names the file for review and offers no auto-fix (declapract plans FIX_MANUAL)
 * .note = bad-practice semantics: return = detected; throw = not detected. the flag clears when each
 *         call declares `serialize` and `deserialize`
 */
export const check: FileCheckFunction = (contents) => {
  if (
    contents &&
    ON_DISK_HINT_PATTERN.test(contents) &&
    isCallWithoutSerdeDeclared({ contents })
  )
    return; // bad practice detected
  throw new Error(
    'does not match bad practice: no on-disk withSimpleCacheAsync without an explicit deserialize',
  );
};
