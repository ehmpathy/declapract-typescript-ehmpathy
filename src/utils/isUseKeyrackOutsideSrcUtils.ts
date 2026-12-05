/**
 * .what = the `src/<dir>/useKeyrack` path, one dir deep, with an optional `.ts` extension
 * .note = group 1 = the dir
 */
const USE_KEYRACK_ONE_DIR_DEEP = /^src\/([^/]+)\/useKeyrack(\.ts)?$/;

/**
 * .what = true when the path names a `useKeyrack` module one dir under `src/`, in a dir other than
 *         `utils`
 * .why  = the tests-node practice ships `useKeyrack` at `src/utils/useKeyrack.ts`. a copy one dir
 *         deep elsewhere — the old practice path `src/.test/`, or a hand copy such as `src/infra/` —
 *         is the copy the converge removes. a copy two or more dirs deep (a template inside a
 *         practice tree, rhachet's own `src/.test/infra/` util) is a different contract, so it is
 *         never selected
 * .note = reads a path with or without its `.ts` extension, so one predicate serves a file path
 *         and a resolved import specifier
 */
export const isUseKeyrackOutsideSrcUtils = (input: { path: string }): boolean => {
  const dir = USE_KEYRACK_ONE_DIR_DEEP.exec(input.path)?.[1] ?? null;
  return dir !== null && dir !== 'utils';
};
