/**
 * .what = the `src/<dir>/useKeyrack` path, one dir deep, with an optional `.prep` suffix and an
 *         optional `.ts` extension
 * .note = group 1 = the dir, group 2 = the `.prep` suffix
 */
const USE_KEYRACK_ONE_DIR_DEEP = /^src\/([^/]+)\/useKeyrack(\.prep)?(\.ts)?$/;

/**
 * .what = true when the path names a `useKeyrack` module one dir under `src/` other than the
 *         practice copy `src/infra/useKeyrack.prep`
 * .why  = the tests-node practice ships `useKeyrack` at `src/infra/useKeyrack.prep.ts`. a copy one
 *         dir deep elsewhere — the old practice path `src/.test/`, or a hand copy such as
 *         `src/utils/` — is the copy the converge removes, and so is a hand copy at `src/infra/`
 *         with no `.prep` suffix. a copy two or more dirs deep (a template inside a practice tree,
 *         rhachet's own `src/.test/infra/` util) is a different contract, so it is never selected
 * .note = reads a path with or without its `.ts` extension, so one predicate serves a file path
 *         and a resolved import specifier
 */
export const isUseKeyrackOutsideSrcUtils = (input: {
  path: string;
}): boolean => {
  const match = USE_KEYRACK_ONE_DIR_DEEP.exec(input.path);
  if (!match) return false;
  const isPracticeCopy = match[1] === 'infra' && match[2] === '.prep';
  return !isPracticeCopy;
};
