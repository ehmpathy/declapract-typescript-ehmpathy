import type { FileCheckFunction, FileFixFunction } from 'declapract';

import {
  hasBareDeprecatedDirSpecifier,
  withBareDeprecatedDirSpecifiersRepointed,
} from './asBareDeprecatedDirSpecifierReplacement';
import { asModuleSpecifiersReplaced } from './asModuleSpecifiersReplaced';
import { isDeferredToDeprecatedDirMove } from './isDeferredToDeprecatedDirMove';

/**
 * .what = whether a specifier names a module of the repo itself: a relative path, the `@/` alias
 *         the tsconfig declares, or a `src/` base path
 * .why  = a package subpath (`some-lib/services/x`) names a dir the package owns; a repoint there
 *         breaks the adopter's build
 */
const isOwnSpecifier = (input: { specifier: string }): boolean =>
  /^(?:\.\.?\/|@\/|src\/)/.test(input.specifier);

/**
 * .what = the first slash-suffixed old dir of each kind in one specifier, repointed at its new dir
 * .note = ordered most specific first, so `/data/dao` is read before `/data/`. a package specifier
 *         is returned as written
 */
const asOldDirSpecifierRepointed = (input: { specifier: string }): string =>
  !isOwnSpecifier(input)
    ? input.specifier
    : asOwnOldDirSpecifierRepointed(input);

/**
 * .what = the old dirs of one own specifier, repointed at their new dirs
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
 * .what = the contents with each module specifier's old dirs repointed, and no other string touched
 * .why  = check and fix read the same specifiers, so the check flags exactly what the fix changes
 */
const asOldDirSpecifiersRepointed = (input: {
  contents: string;
  relativeFilePath: string;
}): string =>
  asModuleSpecifiersReplaced({
    contents: input.contents,
    relativeFilePath: input.relativeFilePath,
    replace: asOldDirSpecifierRepointed,
  });

/**
 * .what = the path the parser reads a file as
 * .note = declapract always passes the path; a caller with no context (a unit test) reads as `.ts`,
 *         the kind this fixer targets most
 */
const asParsePath = (input: { relativeFilePath: string | undefined }): string =>
  input.relativeFilePath ?? 'source.ts';

/**
 * .what = whether any module specifier names an old dir the fix would repoint
 */
const hasOldDirSpecifier = (input: {
  contents: string;
  relativeFilePath: string;
}): boolean => asOldDirSpecifiersRepointed(input) !== input.contents;

const check: FileCheckFunction = (contents, context) => {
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

  // an import whose specifier names an old dir — the same read the fix repoints
  if (
    hasOldDirSpecifier({
      contents,
      relativeFilePath: asParsePath({ relativeFilePath: context?.relativeFilePath }),
    })
  )
    return; // matches bad practice

  // a bare barrel import ('@/src/domain', '../../domain') — the same specifier set the fix repoints (#671)
  if (
    hasBareDeprecatedDirSpecifier({
      contents,
      relativeFilePath: context?.relativeFilePath ?? null,
    })
  )
    return; // matches bad practice

  throw new Error('does not match bad practice');
};

const fix: FileFixFunction = (contents, context) => {
  if (!contents) return { contents };

  // repoint each bare barrel import first, so the slash-suffixed rewrites below never see it (#655)
  const barrelsRepointed = withBareDeprecatedDirSpecifiersRepointed({
    contents,
    relativeFilePath: context?.relativeFilePath ?? null,
  });

  // repoint each slash-suffixed old dir specifier
  return {
    contents: asOldDirSpecifiersRepointed({
      contents: barrelsRepointed,
      relativeFilePath: asParsePath({ relativeFilePath: context?.relativeFilePath }),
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
