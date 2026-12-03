import { FileCheckType, type FileFixFunction } from 'declapract';

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { asCodeWithoutComments } from '../../../../../../../../utils/asCodeWithoutComments';
import { asModuleSpecifiersReplaced } from '../../../../../../../../utils/asModuleSpecifiersReplaced';

// if files exist in any /domain/, this is a bad practice
export const check = FileCheckType.EXISTS;

/**
 * .what = one `export * from './…'` forward line; group 1 is its specifier
 */
const FORWARD_LINE = /^export\s+\*\s+from\s+['"](\.\/[^'"]+)['"];?$/;

/**
 * .what = whether a path is the inner `domain/objects/index.ts` barrel
 */
const isInnerBarrelPath = (input: { relativeFilePath: string }): boolean =>
  /(?:^|\/)domain\/objects\/index\.ts$/.test(input.relativeFilePath);

/**
 * .what = whether a path is the outer `domain/index.ts` barrel
 */
const isOuterBarrelPath = (input: { relativeFilePath: string }): boolean =>
  /(?:^|\/)domain\/index\.ts$/.test(input.relativeFilePath);

/**
 * .what = the contents of a file on disk, or null when the file is absent
 * .why  = the one disk read this fix performs; every caller composes it by name
 */
const getOneFileContents = (input: { absolutePath: string }): string | null =>
  existsSync(input.absolutePath)
    ? readFileSync(input.absolutePath, 'utf-8')
    : null;

/**
 * .what = the code lines of a barrel, comments dropped
 */
const asCodeLines = (contents: string): string[] =>
  asCodeWithoutComments({ source: contents })
    .split('\n')
    .flatMap((line) => (line.trim().length ? [line.trim()] : []));

/**
 * .what = the `./…` specifier of each forward line in a barrel
 * .why  = the merge reads which forwards a barrel already has, so a rerun appends naught
 */
const getAllBarrelForwards = (input: { contents: string }): string[] =>
  asCodeLines(input.contents).flatMap((line) => {
    const forward = line.match(FORWARD_LINE)?.[1];
    return forward ? [forward] : [];
  });

/**
 * .what = the `./…` forwards an outer `domain/index.ts` barrel has beside its `./objects` forward,
 *         or null when the file is not such a barrel (a line that is no `export * from './…'` forward,
 *         or no `./objects` forward at all)
 * .why  = both barrels move onto one path, `domain.objects/index.ts`. the outer one, once its
 *         `./objects` forward is stripped, has no export of its own, so it must yield the path to
 *         the inner barrel, or every domain export vanishes from the barrel with no error (#655).
 *         an outer barrel of `./objects` plus `./constants` is still a pure forwarder, and yields
 *         too, with its other forwards carried along (#848.3)
 */
const asOuterBarrelForwards = (input: {
  contents: string;
}): string[] | null => {
  const lines = asCodeLines(input.contents);
  const forwards = getAllBarrelForwards({ contents: input.contents });
  if (forwards.length !== lines.length) return null;
  if (!forwards.includes('./objects')) return null;
  return forwards
    .filter((forward) => forward !== './objects')
    .flatMap((forward) => [forward.replace(/^\.\/objects\//, './')]);
};

/**
 * .what = the barrel contents, with each forward it lacks appended
 * .note = a union, so a rerun appends naught
 */
const asContentsWithForwardsCarried = (input: {
  contents: string;
  forwards: string[];
}): string => {
  const present = new Set(getAllBarrelForwards({ contents: input.contents }));
  const absent = input.forwards.filter((forward) => !present.has(forward));
  if (!absent.length) return input.contents;
  const lines = absent.flatMap((forward) => [`export * from '${forward}';`]);
  return `${input.contents.replace(/\s*$/, '')}\n${lines.join('\n')}\n`;
};

/**
 * .what = the contents of an outer `domain/index.ts` barrel, its `./objects` forward dropped
 * .why  = `domain/objects` flattens into `domain.objects`, the outer barrel's own new dir, so that
 *         forward would name the barrel itself
 */
const asContentsWithoutObjectsForward = (input: {
  contents: string;
  relativeFilePath: string;
}): string =>
  isOuterBarrelPath(input)
    ? input.contents.replace(
        /export\s+\*\s+from\s+['"]\.\/objects\/?['"];?\n?/g,
        '',
      )
    : input.contents;

/**
 * .what = the path a `/domain/` file moves to
 * .note = the lookahead leaves the slash after each segment unconsumed, so adjacent segments
 *         (`/domain/domain/`) each move. a consumed slash left the second `domain` segment in
 *         place, which the `src/**\/domain/**\/*` glob then matched again on the next apply.
 */
const asPathMoved = (input: { relativeFilePath: string }): string =>
  input.relativeFilePath
    .replace(/\/domain\/objects(?=\/)/g, '/domain.objects')
    .replace(/\/domain(?=\/)/g, '/domain.objects');

/**
 * .what = a relative specifier, repointed so it names the same module from the moved file
 * .why  = a file and the module it imports may each move; the specifier is joined to the file's old
 *         dir, its target moved by the same rule as the file, then made relative to the file's new
 *         dir. one rule at every depth: a nested `domain/objects/a/B.ts` moves up a dir as a direct
 *         child does, and its `'../../constants'` (old `domain/constants`) reads `'../constants'`
 */
const asRelativeSpecifierMoved = (input: {
  specifier: string;
  relativeFilePath: string;
}): string => {
  const targetOld = path.posix
    .join(path.posix.dirname(input.relativeFilePath), input.specifier)
    .replace(/\/$/, ''); // `'../'` and `'..'` name one dir
  // a slash at the end lets the move rule see the last segment as a dir (`src/domain` → `src/domain.objects`)
  const targetNew = asPathMoved({ relativeFilePath: `${targetOld}/` }).replace(
    /\/$/,
    '',
  );
  const dirNew = path.posix.dirname(
    asPathMoved({ relativeFilePath: input.relativeFilePath }),
  );
  // the specifier still names its module from the new dir → keep it as written
  if (path.posix.join(dirNew, input.specifier).replace(/\/$/, '') === targetNew)
    return input.specifier;
  const relative = path.posix.relative(dirNew, targetNew) || '.';
  const specifierNew = relative.startsWith('.') ? relative : `./${relative}`;
  return input.specifier.endsWith('/') ? `${specifierNew}/` : specifierNew; // keep the author's slash
};

/**
 * .what = the contents with each relative module specifier repointed for the move, and no other
 *         string touched
 * .note = a bare specifier (a package, an alias) is left to the old-import-paths fixers
 */
const asContentsWithRelativeSpecifiersMoved = (input: {
  contents: string;
  relativeFilePath: string;
}): string =>
  asModuleSpecifiersReplaced({
    contents: input.contents,
    relativeFilePath: input.relativeFilePath,
    replace: ({ specifier }) =>
      /^\.\.?(?:\/|$)/.test(specifier)
        ? asRelativeSpecifierMoved({
            specifier,
            relativeFilePath: input.relativeFilePath,
          })
        : specifier,
  });

/**
 * .what = the forwards of the outer barrel that sits beside the inner `domain/objects/index.ts`, if any
 */
const getAllOuterForwardsBesideInner = (input: {
  innerRelativeFilePath: string;
  projectRoot: string | null;
}): string[] => {
  if (!input.projectRoot) return [];
  const contents = getOneFileContents({
    absolutePath: path.join(
      input.projectRoot,
      path.dirname(path.dirname(input.innerRelativeFilePath)),
      'index.ts',
    ),
  });
  if (!contents) return [];
  return asOuterBarrelForwards({ contents }) ?? [];
};

/**
 * .what = the forwards an outer barrel already landed in the merged barrel, before the inner moved
 * .why  = the outer barrel yields in this same apply when it runs first; the inner move must keep
 *         what it landed, or the forwards drop
 */
const getAllForwardsLanded = (input: {
  movedRelativeFilePath: string;
  relativeFilePath: string;
  projectRoot: string | null;
}): string[] => {
  if (!input.projectRoot) return [];
  if (input.movedRelativeFilePath === input.relativeFilePath) return [];
  const contents = getOneFileContents({
    absolutePath: path.join(input.projectRoot, input.movedRelativeFilePath),
  });
  if (!contents) return [];
  return getAllBarrelForwards({ contents }).filter(
    (forward) => forward !== './objects',
  );
};

/**
 * .what = whether a file is an outer `domain/index.ts` barrel (pure forwards, `./objects` among them),
 *         and where the inner barrel sits: not yet moved, or moved
 * .why  = apply order across files is not guaranteed, so the outer barrel must read which side of
 *         the move the inner one is on
 * .note = rests on assumption [a001]: one fix runs at a time, in any order
 */
const getOneOuterBarrelBesideInner = (input: {
  contents: string | null;
  relativeFilePath: string;
  projectRoot: string | null;
}): {
  forwards: string[];
  inner: 'unmoved' | 'moved';
  innerContents: string;
  innerRelativeFilePath: string;
} | null => {
  if (!input.contents || !input.projectRoot) return null;
  if (!isOuterBarrelPath(input)) return null;
  const forwards = asOuterBarrelForwards({ contents: input.contents });
  if (!forwards) return null;

  // the inner barrel, after its move
  const movedRelativeFilePath = path.posix.join(
    path.posix.dirname(path.posix.dirname(input.relativeFilePath)),
    'domain.objects',
    'index.ts',
  );
  const moved = getOneFileContents({
    absolutePath: path.join(input.projectRoot, movedRelativeFilePath),
  });
  if (moved !== null)
    return {
      forwards,
      inner: 'moved',
      innerContents: moved,
      innerRelativeFilePath: movedRelativeFilePath,
    };

  // the inner barrel, before its move
  const unmovedRelativeFilePath = path.posix.join(
    path.posix.dirname(input.relativeFilePath),
    'objects',
    'index.ts',
  );
  const unmoved = getOneFileContents({
    absolutePath: path.join(input.projectRoot, unmovedRelativeFilePath),
  });
  if (unmoved !== null)
    return {
      forwards,
      inner: 'unmoved',
      innerContents: unmoved,
      innerRelativeFilePath: unmovedRelativeFilePath,
    };
  return null;
};

/**
 * .what = whether the inner barrel's move carries every line of the barrel already at its new path
 * .why  = the inner barrel merges onto a landed barrel by its forwards alone. a landed line that is
 *         no forward (an outer barrel's own `export const`, moved as a plain file) would drop when the
 *         inner barrel lands, unless the inner barrel has that line too (it landed there before)
 */
const isLandedBarrelCarriedByInner = (input: {
  landed: string;
  inner: string;
  innerRelativeFilePath: string;
}): boolean => {
  const innerLines = new Set(
    asCodeLines(
      asContentsWithRelativeSpecifiersMoved({
        contents: input.inner,
        relativeFilePath: input.innerRelativeFilePath,
      }),
    ),
  );
  return asCodeLines(input.landed)
    .filter((line) => !FORWARD_LINE.test(line))
    .every((line) => innerLines.has(line));
};

/**
 * .what = every other source path whose move lands on the same new path as this one, the new path
 *         itself included
 * .why  = `domain/Foo.ts` and `domain/objects/Foo.ts` both move to `domain.objects/Foo.ts`; each
 *         `/domain.objects` segment of the new path came from `/domain`, `/domain/objects`, or was
 *         already `/domain.objects`, so the group is the product of those three per segment
 */
const getAllMoveTwinPaths = (input: { relativeFilePath: string }): string[] => {
  const target = asPathMoved({ relativeFilePath: input.relativeFilePath });
  const parts = target.split(/(?<=\/domain\.objects)(?=\/)/);
  const candidates = parts.reduce<string[]>(
    (prefixes, part) => {
      const isMoved = part.endsWith('/domain.objects');
      const stem = part.slice(0, -'/domain.objects'.length);
      const options = isMoved
        ? [`${stem}/domain`, `${stem}/domain/objects`, part]
        : [part];
      return prefixes.flatMap((prefix) =>
        options.flatMap((option) => [`${prefix}${option}`]),
      );
    },
    [''],
  );
  return candidates.filter(
    (candidate) =>
      candidate !== input.relativeFilePath &&
      asPathMoved({ relativeFilePath: candidate }) === target,
  );
};

/**
 * .what = whether a twin on disk may share this file's new path without a loss
 * .why  = only the barrel pair merges: the inner barrel takes a landed barrel whose every line it
 *         carries, and an outer barrel of pure forwards yields to the inner one. any other twin with
 *         other contents would be overwritten, or would overwrite this file
 */
const isTwinMergeable = (input: {
  contents: string;
  relativeFilePath: string;
  twinContents: string;
  twinRelativeFilePath: string;
}): boolean => {
  if (input.twinContents === input.contents) return true;
  if (!isInnerBarrelPath(input)) return false;
  const isTwinOuter = isOuterBarrelPath({
    relativeFilePath: input.twinRelativeFilePath,
  });
  if (isTwinOuter)
    return asOuterBarrelForwards({ contents: input.twinContents }) !== null;
  return isLandedBarrelCarriedByInner({
    landed: input.twinContents,
    inner: input.contents,
    innerRelativeFilePath: input.relativeFilePath,
  });
};

/**
 * .what = whether this file's move shares its new path with a different file on disk
 * .why  = a move that shares its new path with another file would overwrite it, or be overwritten,
 *         and the repo would lose a file with no error. the read covers every twin, moved or not, so
 *         each member of the group is left as found whatever the apply order, and the plan reads the
 *         same before the first apply as after it
 */
const isMoveOntoOtherFile = (input: {
  contents: string | null | undefined;
  relativeFilePath: string;
  projectRoot: string | null;
}): boolean => {
  const { projectRoot, contents } = input;
  if (!projectRoot || contents === null || contents === undefined) return false;
  return getAllMoveTwinPaths(input).some((twinRelativeFilePath) => {
    const twinContents = getOneFileContents({
      absolutePath: path.join(projectRoot, twinRelativeFilePath),
    });
    if (twinContents === null) return false;
    return !isTwinMergeable({
      contents,
      relativeFilePath: input.relativeFilePath,
      twinContents,
      twinRelativeFilePath,
    });
  });
};

/**
 * .what = move a `/domain/` file to `/domain.objects/`; an outer barrel yields to the inner one
 * .why  = an outer barrel of pure forwards has no export of its own, so if it won the merged path
 *         every domain export would vanish with no error (#655). it carries its other forwards into
 *         the merged barrel in the same step (#848.3)
 * .note = a move onto a different file already at the new path leaves this file as found, so the
 *         plan flags it on every run until a human merges the two; no file is lost in silence
 */
export const fix: FileFixFunction = (contents, context) => {
  const projectRoot = context.getProjectRootDirectory?.() ?? null;
  const outer = getOneOuterBarrelBesideInner({
    contents,
    relativeFilePath: context.relativeFilePath,
    projectRoot,
  });

  // a move onto a different file already there would overwrite it: leave this one as found
  const isCollision =
    !outer &&
    isMoveOntoOtherFile({
      contents,
      relativeFilePath: context.relativeFilePath,
      projectRoot,
    });
  if (isCollision) return { contents: contents ?? null };
  if (!outer) return fixAt(contents, context);

  // no other forward to carry: yield outright
  if (!outer.forwards.length) return { contents: null };

  // the inner barrel has not moved yet: move it in its place. this file is still on disk, so the
  // move carries its forwards, and the result lands on the merged path, which removes this file
  if (outer.inner === 'unmoved')
    return fixAt(outer.innerContents, {
      ...context,
      relativeFilePath: outer.innerRelativeFilePath,
    });

  // the inner barrel moved already: carry the forwards into it, then yield
  const merged = asContentsWithForwardsCarried({
    contents: outer.innerContents,
    forwards: outer.forwards,
  });
  return merged === outer.innerContents
    ? { contents: null }
    : { contents: merged, relativeFilePath: outer.innerRelativeFilePath };
};

/**
 * .what = move one `/domain/` file to its `/domain.objects/` path, its imports repointed
 * .why  = a direct child of `domain/objects/` moves up one dir; a barrel drops its `./objects`
 *         prefix; the inner barrel carries the outer barrel's forwards (#848.3)
 */
const fixAt: FileFixFunction = (contents, context) => {
  const projectRoot = context.getProjectRootDirectory?.() ?? null;
  const newPath = asPathMoved({ relativeFilePath: context.relativeFilePath });
  // an absent file moves as absent; an empty file moves as empty, never deleted
  if (contents === null || contents === undefined)
    return { contents: null, relativeFilePath: newPath };

  // each relative specifier names the same module from the moved path, at any depth, barrel or
  // not (#848.4); an outer barrel first drops its `./objects` forward, which would name itself
  const repointed = asContentsWithRelativeSpecifiersMoved({
    contents: asContentsWithoutObjectsForward({
      contents,
      relativeFilePath: context.relativeFilePath,
    }),
    relativeFilePath: context.relativeFilePath,
  });

  // the inner barrel carries the forwards of the outer barrel beside it, and those already landed
  const carried = isInnerBarrelPath({
    relativeFilePath: context.relativeFilePath,
  })
    ? asContentsWithForwardsCarried({
        contents: repointed,
        forwards: [
          ...getAllOuterForwardsBesideInner({
            innerRelativeFilePath: context.relativeFilePath,
            projectRoot,
          }),
          ...getAllForwardsLanded({
            movedRelativeFilePath: newPath,
            relativeFilePath: context.relativeFilePath,
            projectRoot,
          }),
        ],
      })
    : repointed;

  return { contents: carried, relativeFilePath: newPath };
};
