import type {
  JestConfigEntry,
  JestConfigValue,
} from './getAllJestConfigEntries';

/**
 * .what = the testPathIgnorePatterns entries a past template shipped, which a repo carries as its own
 * .why  = an upgrade from an older template must never read the template's own past entries as the
 *         repo's additions, or every such repo would halt on its first upgrade
 * .note = a string literal compares by value, so a repo that quotes `"/node_modules/"` reads as the
 *         template's own too; a `${…}` template or a spread compares by its source text
 * .note = `jestIntegrationConfigShippedHistory.parity` reddens when a template ships an entry this
 *         list lacks
 */
const IGNORE_PATTERNS_SHIPPED_BEFORE = [
  '/node_modules/',
  '/.agent/',
  '`${rootDirPattern}/\\\\.agent/(?!repo=\\\\.this(/|$))`',
  '`${rootDirPattern}/\\\\.temp/`',
  '...excludes',
];

/**
 * .what = one pattern entry as it compares: a string literal by its value, so `'/x/'` and `"/x/"`
 *         name one pattern; any other entry (a `${…}` template, a spread) by its text as written,
 *         since its value is only known at runtime
 */
const asIgnorePatternKey = (input: { value: JestConfigValue }): string => {
  if (input.value.kind === 'string') return input.value.value;
  if (input.value.kind === 'expression') return input.value.text;
  if (input.value.kind === 'empty') return 'null';
  return '[…]';
};

/**
 * .what = one pattern entry as the refusal names it: a string literal quoted, else as written
 */
const asIgnorePatternLabel = (input: { value: JestConfigValue }): string =>
  input.value.kind === 'string'
    ? `'${input.value.value}'`
    : asIgnorePatternKey(input);

/**
 * .what = the entries a config sets `testPathIgnorePatterns` to
 * .note = undefined when the key is absent; null when its value cannot be read (a variable, a
 *         call), since its entries are then unknown
 */
const getAllIgnorePatternValues = (input: {
  entries: JestConfigEntry[];
}): JestConfigValue[] | null | undefined => {
  const found = input.entries.find(
    (entry) => entry.key === 'testPathIgnorePatterns',
  );
  if (!found) return undefined;
  return found.value.kind === 'array' ? found.value.entries : null;
};

/**
 * .what = the testPathIgnorePatterns entries a repo added to its integration config, which the
 *         template does not carry
 * .why  = the template is rewritten whole on upgrade, so an added entry would drop in silence and the
 *         suite it kept out of ci would run, and go red (#829 #849). the seam that keeps it is
 *         `jest.integration.excludes.ts`, which the template spreads and the practice never writes
 * .note = a list that cannot be read is returned whole as foreign, never treated as empty
 */
export const getAllForeignIgnorePatterns = (input: {
  entries: JestConfigEntry[];
  entriesDeclared: JestConfigEntry[];
}): string[] => {
  const values = getAllIgnorePatternValues({ entries: input.entries });
  if (values === undefined) return [];
  if (values === null) return ['testPathIgnorePatterns'];

  const owned = new Set([
    ...IGNORE_PATTERNS_SHIPPED_BEFORE,
    ...Array.from(
      getAllIgnorePatternValues({ entries: input.entriesDeclared }) ?? [],
      (value) => asIgnorePatternKey({ value }),
    ),
  ]);
  return values
    .filter((value) => !owned.has(asIgnorePatternKey({ value })))
    .flatMap((value) => [asIgnorePatternLabel({ value })]);
};
