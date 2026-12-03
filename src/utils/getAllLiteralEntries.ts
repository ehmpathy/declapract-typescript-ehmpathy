/**
 * .what = the top-level entries of the array or object literal that opens at `openAt`, as source text
 * .why  = a jest config is typescript, so its keys and its pattern lists are read as written; one
 *         string-aware scan serves each reader, so a `,` or a closer inside a string, a nested array,
 *         or a call never ends an entry
 * .note = returns null when `openAt` is no `[` or `{`; each entry is trimmed, and empties dropped
 */
export const getAllLiteralEntries = (input: {
  code: string;
  openAt: number;
}): string[] | null => {
  const opener = input.code[input.openAt];
  if (opener !== '[' && opener !== '{') return null;

  const entries: string[] = [];
  let entry = '';
  let quote: string | null = null;
  let depth = 0;
  for (const char of input.code.slice(input.openAt + 1)) {
    if (quote) {
      entry += char;
      if (char === quote && !entry.endsWith(`\\${char}`)) quote = null;
      continue;
    }
    if (char === "'" || char === '"' || char === '`') quote = char;
    if (char === '[' || char === '(' || char === '{') depth += 1;
    if ((char === ']' || char === ')' || char === '}') && depth === 0) {
      entries.push(entry);
      break;
    }
    if (char === ']' || char === ')' || char === '}') depth -= 1;
    if (char === ',' && depth === 0) {
      entries.push(entry);
      entry = '';
      continue;
    }
    entry += char;
  }
  return Array.from(entries, (one) => one.trim()).filter(
    (one) => one.length > 0,
  );
};
