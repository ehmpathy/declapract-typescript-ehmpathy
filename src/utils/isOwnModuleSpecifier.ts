/**
 * .what = whether a module specifier names a module of the repo itself
 * .why  = each old-dir fixer repoints only the repo's own modules. the forms: a relative path
 *         (`./x`, `../x`, `..`), the `@/` alias the typescript tsconfigs declare, the retired `@src/`
 *         alias, and a `src/` base path. a package specifier (`some-lib/services/x`) names a dir the
 *         package owns, and a repoint there breaks the adopter's build
 * .note = one test for every reader, so two fixers never disagree on what the repo owns
 */
export const isOwnModuleSpecifier = (input: { specifier: string }): boolean =>
  /^(?:\.\.?(?:\/|$)|@\/|@src\/|src\/)/.test(input.specifier);
