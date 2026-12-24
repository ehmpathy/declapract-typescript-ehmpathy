import type { HasMetadata } from 'type-fns';
import * as typeFns from 'type-fns';

import { TYPE_FNS_TWINS } from './genSimpleTypeGuardsImportDeclaration';

// a type-only twin has no runtime value, so tsc proves it: this record fails to compile if type-fns
// drops one, and its keys name each type-only twin for the runtime check below
type TypeOnlyTwins = { HasMetadata: HasMetadata<{ id: string }> };
const TYPE_ONLY_TWINS: string[] = ['HasMetadata'] satisfies (keyof TypeOnlyTwins)[];

/**
 * .what = clamps #848.2: every symbol the fix moves onto `type-fns` is one `type-fns` exports
 * .why  = the list restates a fact about another package; a twin it drops would move an import onto
 *         an absent export, and the consumer's tsc would go red after the apply
 * .teeth = add a symbol `type-fns` lacks to TYPE_FNS_TWINS and the runtime check goes red
 */
describe('TYPE_FNS_TWINS', () => {
  test('[#848] each twin is a runtime export of the installed type-fns, or a type-only export tsc proves', () => {
    const absent = TYPE_FNS_TWINS.filter(
      (name) => !TYPE_ONLY_TWINS.includes(name) && !(name in typeFns),
    );
    expect(absent).toEqual([]);
  });

  test('[#848] each type-only twin is in the list', () => {
    expect(TYPE_ONLY_TWINS.filter((name) => !TYPE_FNS_TWINS.includes(name))).toEqual([]);
  });
});
