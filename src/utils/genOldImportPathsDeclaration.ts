import type { FileCheckFunction, FileFixFunction } from 'declapract';

import {
  hasBareDeprecatedDirSpecifier,
  withBareDeprecatedDirSpecifiersRepointed,
} from './asBareDeprecatedDirSpecifierReplacement';
import { isDeferredToDeprecatedDirMove } from './isDeferredToDeprecatedDirMove';

/**
 * .what = a module specifier as an import, export, dynamic import, or require writes it: the lead
 *         keyword, the quote, and the specifier text
 * .why  = check and fix read the same specifiers, so the fix rewrites no string outside an import
 *         (a `fetch('/api/data/users')` beside an old import stays as written), and the check flags
 *         exactly what the fix would change
 */
const MODULE_SPECIFIER =
  /(\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)(['"])([^'"\n]*)\2/g;

/**
 * .what = each slash-suffixed old dir in one quoted specifier, repointed at its new dir
 * .note = ordered most specific first, so `/data/dao` is read before `/data/`
 */
const asOldDirSpecifierRepointed = (input: { quoted: string }): string =>
  input.quoted
    // data layer fixes
    .replace(/(['"])([^'"]*?)\/data\/dao\b/g, '$1$2/access/daos')
    .replace(/(['"])([^'"]*?)\/data\/clients\b/g, '$1$2/access/sdks')
    .replace(/(['"])([^'"]*?)\/data\//g, '$1$2/access/')
    // domain layer fixes
    .replace(/(['"])([^'"]*?)\/domain\/objects\b/g, '$1$2/domain.objects')
    .replace(/(['"])([^'"]*?)\/domain\//g, '$1$2/domain.objects/')
    // logic layer fixes
    .replace(/(['"])([^'"]*?)\/logic\//g, '$1$2/domain.operations/')
    // model layer fixes (old structure before domain.objects)
    .replace(/(['"])([^'"]*?)\/model\/domainObjects\b/g, '$1$2/domain.objects')
    .replace(/(['"])([^'"]*?)\/model\//g, '$1$2/domain.objects/')
    // services layer fixes (services = business logic, not service clients)
    .replace(/(['"])([^'"]*?)\/services\//g, '$1$2/domain.operations/')
    // nonpublished modules dir fix
    .replace(
      /(['"])([^'"]*?)\/__nonpublished_modules__\//g,
      '$1$2/_topublish/',
    );

/**
 * .what = the contents with each module specifier's old dirs repointed, and no other string touched
 */
const asOldDirSpecifiersRepointed = (input: { contents: string }): string =>
  input.contents.replace(
    MODULE_SPECIFIER,
    (_match, lead: string, quote: string, specifier: string) =>
      `${lead}${asOldDirSpecifierRepointed({ quoted: `${quote}${specifier}${quote}` })}`,
  );

/**
 * .what = whether any module specifier names an old dir the fix would repoint
 */
const hasOldDirSpecifier = (input: { contents: string }): boolean =>
  asOldDirSpecifiersRepointed(input) !== input.contents;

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
  if (hasOldDirSpecifier({ contents })) return; // matches bad practice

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
    contents: asOldDirSpecifiersRepointed({ contents: barrelsRepointed }),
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
