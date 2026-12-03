import type { FileCheckFunction, FileFixFunction } from 'declapract';

import { asBareDeprecatedDirSpecifierReplacement } from './asBareDeprecatedDirSpecifierReplacement';
import { asModuleSpecifiersReplaced } from './asModuleSpecifiersReplaced';
import { isDeferredToDeprecatedDirMove } from './isDeferredToDeprecatedDirMove';
import { isOwnModuleSpecifier } from './isOwnModuleSpecifier';

/**
 * .what = the old dirs of one own specifier, repointed at their new dirs
 * .note = ordered most specific first, so `/data/dao` is read before `/data/`
 */
const asOwnOldDirSpecifierRepointed = (input: { specifier: string }): string =>
  input.specifier
    // data layer fixes
    .replace(/^(.*?)\/data\/dao\b/, '$1/access/daos')
    .replace(/^(.*?)\/data\/clients\b/, '$1/access/sdks')
    .replace(/^(.*?)\/data\//, '$1/access/')
    // domain layer fixes
    .replace(/^(.*?)\/domain\/objects\b/, '$1/domain.objects')
    .replace(/^(.*?)\/domain\//, '$1/domain.objects/')
    // logic layer fixes
    .replace(/^(.*?)\/logic\//, '$1/domain.operations/')
    // the oldest layer, before domain.objects
    .replace(/^(.*?)\/model\/domainObjects\b/, '$1/domain.objects')
    .replace(/^(.*?)\/model\//, '$1/domain.objects/')
    // services layer fixes (services = business logic, not service clients)
    .replace(/^(.*?)\/services\//, '$1/domain.operations/')
    // nonpublished modules dir fix
    .replace(/^(.*?)\/__nonpublished_modules__\//, '$1/_topublish/');

/**
 * .what = one specifier, repointed at its new dir: a bare barrel (`'@/src/domain'`, `'../../domain'`)
 *         by its own rule, else each slash-suffixed old dir. a package specifier is returned as written
 * .why  = one transform per specifier, so the bare and the slashed rules never see each other's
 *         output (#655), and the check and fix diff the same result
 */
const asOldDirSpecifierRepointed = (input: {
  specifier: string;
  relativeFilePath: string | null;
}): string => {
  if (!isOwnModuleSpecifier(input)) return input.specifier;
  const bare = asBareDeprecatedDirSpecifierReplacement(input);
  return bare ?? asOwnOldDirSpecifierRepointed(input);
};

/**
 * .what = the contents with each module specifier's old dirs repointed, and no other string touched
 * .why  = check and fix read the same output, so the check flags exactly what the fix changes
 * .note = declapract always passes the path; a caller with no context (a unit test) parses as `.ts`
 *         and lands no relative bare barrel, since there is no importer path to land it from
 */
const asOldDirSpecifiersRepointed = (input: {
  contents: string;
  relativeFilePath: string | null;
}): string =>
  asModuleSpecifiersReplaced({
    contents: input.contents,
    relativeFilePath: input.relativeFilePath ?? 'source.ts',
    replace: ({ specifier }) =>
      asOldDirSpecifierRepointed({
        specifier,
        relativeFilePath: input.relativeFilePath,
      }),
  });

const check: FileCheckFunction = (contents, context) => {
  // an absent file cannot match the bad practice; a throw is how a bad-practice check says so
  if (!contents) throw new Error('no contents');

  // defer a file still under a deprecated dir to its peer dir-move: the move
  // relocates it this pass, then this rewrite fires at the new path next pass.
  // the two never touch one file in one apply, so no relocate+rewrite ENOENT.
  if (
    isDeferredToDeprecatedDirMove({
      relativeFilePath: context?.relativeFilePath,
    })
  )
    throw new Error('deferred to peer dir-move this pass');

  // an import whose specifier names an old dir, barrel or slashed: the same read the fix repoints (#671)
  const repointed = asOldDirSpecifiersRepointed({
    contents,
    relativeFilePath: context?.relativeFilePath ?? null,
  });
  if (repointed !== contents) return; // matches bad practice

  throw new Error('does not match bad practice');
};

const fix: FileFixFunction = (contents, context) => {
  if (!contents) return { contents };
  return {
    contents: asOldDirSpecifiersRepointed({
      contents,
      relativeFilePath: context?.relativeFilePath ?? null,
    }),
  };
};

/**
 * .what = the check and fix that repoint an import of an old src dir at its new dir
 * .why  = one util serves both the `.ts` and `.tsx` globs, since a declaration cannot import a
 *         glob-named peer: `declapract compile` renames `*` to `<star>` in paths, not in imports
 */
export const genOldImportPathsDeclaration = (): {
  check: FileCheckFunction;
  fix: FileFixFunction;
} => ({ check, fix });
