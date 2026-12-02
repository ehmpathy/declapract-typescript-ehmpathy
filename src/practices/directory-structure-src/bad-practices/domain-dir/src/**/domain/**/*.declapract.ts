import { FileCheckType, type FileFixFunction } from 'declapract';

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

// if files exist in any /domain/, this is a bad practice
export const check = FileCheckType.EXISTS;

/**
 * .what = whether a file is an outer `domain/index.ts` barrel that only forwards `./objects`,
 *         beside an inner `domain/objects/index.ts` barrel.
 * .why  = both barrels move onto one path, `domain.objects/index.ts`. the outer one, once its
 *         `./objects` forward is stripped, holds no export — and if it wins the path, every domain
 *         export vanishes from the barrel with no error (#655). the inner barrel holds the real
 *         list, so the outer one must yield the path to it.
 */
const FORWARD_LINE = /^export\s+\*\s+from\s+['"](\.\/[^'"]+)['"];?$/;

/**
 * .what = the code lines of a barrel, comments dropped
 */
const asCodeLines = (contents: string): string[] =>
  contents
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .split('\n')
    .flatMap((line) => (line.trim().length ? [line.trim()] : []));

/**
 * .what = the `./…` forwards an outer `domain/index.ts` barrel has beside its `./objects` forward,
 *         or null when the file is not such a barrel (a line that is no `export * from './…'` forward,
 *         or no `./objects` forward at all)
 * .why  = #848.3: an outer barrel of `./objects` plus `./constants` is still a pure forwarder, and
 *         must yield the path to the inner barrel too, with its other forwards carried along.
 */
const asOuterBarrelForwards = (input: {
  contents: string;
}): string[] | null => {
  const specifiers = asCodeLines(input.contents).flatMap((line) => [
    line.match(FORWARD_LINE)?.[1] ?? null,
  ]);
  if (specifiers.some((specifier) => specifier === null)) return null;
  if (!specifiers.includes('./objects')) return null;
  return specifiers
    .filter((specifier): specifier is string => specifier !== './objects')
    .flatMap((specifier) => [specifier.replace(/^\.\/objects\//, './')]);
};

/**
 * .what = the barrel contents, with each forward it lacks appended
 * .note = a union, so a rerun appends naught
 */
const withForwardsCarried = (input: {
  contents: string;
  forwards: string[];
}): string => {
  const present = new Set(
    asCodeLines(input.contents).flatMap((line) => [
      line.match(FORWARD_LINE)?.[1],
    ]),
  );
  const absent = input.forwards.filter((forward) => !present.has(forward));
  if (!absent.length) return input.contents;
  const lines = absent.flatMap((forward) => [`export * from '${forward}';`]);
  return `${input.contents.replace(/\s*$/, '')}\n${lines.join('\n')}\n`;
};

/**
 * .what = the forwards of the outer barrel that sits beside the inner `domain/objects/index.ts`, if any
 */
const readOuterForwardsBesideInner = (input: {
  innerRelativeFilePath: string;
  projectRoot: string | null;
}): string[] => {
  if (!input.projectRoot) return [];
  const outerPath = path.join(
    input.projectRoot,
    path.dirname(path.dirname(input.innerRelativeFilePath)),
    'index.ts',
  );
  if (!existsSync(outerPath)) return [];
  return (
    asOuterBarrelForwards({ contents: readFileSync(outerPath, 'utf-8') }) ?? []
  );
};

/**
 * .what = whether a file is an outer `domain/index.ts` barrel (pure forwards, `./objects` among them),
 *         and where the inner barrel sits: not yet moved, or moved
 */
const readOuterBarrelBesideInner = (input: {
  contents: string | null;
  relativeFilePath: string;
  projectRoot: string | null;
}): {
  forwards: string[];
  inner: 'unmoved' | 'moved';
  movedPath: string;
} | null => {
  if (!input.contents || !input.projectRoot) return null;
  if (!/(?:^|\/)domain\/index\.ts$/.test(input.relativeFilePath)) return null;
  const forwards = asOuterBarrelForwards({ contents: input.contents });
  if (!forwards) return null;
  // the inner barrel, before its move or after it (apply order is not guaranteed)
  const domainDir = path.join(
    input.projectRoot,
    path.dirname(input.relativeFilePath),
  );
  const movedAbsolute = path.join(
    path.dirname(domainDir),
    'domain.objects',
    'index.ts',
  );
  const movedPath = path.posix.join(
    path.posix.dirname(path.posix.dirname(input.relativeFilePath)),
    'domain.objects',
    'index.ts',
  );
  if (existsSync(movedAbsolute)) return { forwards, inner: 'moved', movedPath };
  if (existsSync(path.join(domainDir, 'objects', 'index.ts')))
    return { forwards, inner: 'unmoved', movedPath };
  return null;
};

export const fix: FileFixFunction = (contents, context) => {
  const projectRoot = context.getProjectRootDirectory?.() ?? null;

  // an outer barrel of pure forwards yields the path to the inner barrel (#655), and carries its
  // other forwards into the merged barrel in the same step (#848.3)
  const outer = readOuterBarrelBesideInner({
    contents,
    relativeFilePath: context.relativeFilePath,
    projectRoot,
  });
  if (outer) {
    // no other forward to carry: yield outright
    if (!outer.forwards.length) return { contents: null };
    // the inner barrel has not moved yet: move it in its place. this file is still on disk, so the
    // move carries its forwards, and the result lands on the merged path, which removes this file
    if (outer.inner === 'unmoved') {
      const innerRelativeFilePath = path.posix.join(
        path.posix.dirname(context.relativeFilePath),
        'objects',
        'index.ts',
      );
      const inner = readFileSync(
        path.join(projectRoot!, innerRelativeFilePath),
        'utf-8',
      );
      return fixAt(inner, {
        ...context,
        relativeFilePath: innerRelativeFilePath,
      });
    }
    // the inner barrel moved already: carry the forwards into it, then yield
    const moved = readFileSync(
      path.join(projectRoot!, outer.movedPath),
      'utf-8',
    );
    const merged = withForwardsCarried({
      contents: moved,
      forwards: outer.forwards,
    });
    return merged === moved
      ? { contents: null }
      : { contents: merged, relativeFilePath: outer.movedPath };
  }

  return fixAt(contents, context);
};

const fixAt: FileFixFunction = (contents, context) => {
  const projectRoot = context.getProjectRootDirectory?.() ?? null;

  // move any /domain/objects/* to /domain.objects/*
  // move any /domain/* to /domain.objects/*
  // .note = the lookahead leaves the slash after each segment unconsumed, so adjacent segments
  //         (`/domain/domain/`) each move. a consumed slash left the second `domain` segment in
  //         place, which the `src/**/domain/**/*` glob then matched again on the next apply.
  const newPath = context.relativeFilePath
    .replace(/\/domain\/objects(?=\/)/g, '/domain.objects')
    .replace(/\/domain(?=\/)/g, '/domain.objects');

  let fixedContents = contents;

  // fix relative imports for files DIRECTLY in domain/objects/ that move to domain.objects/
  // these files move UP one directory level, so reduce ../ by one
  // note: nested files (domain/objects/nested/Deep.ts) stay at same depth, no transform
  const isDirectChildOfDomainObjects = /\/domain\/objects\/[^/]+$/.test(
    context.relativeFilePath,
  );
  if (fixedContents && isDirectChildOfDomainObjects) {
    // .note = a bare '..' (no slash after it) is reached too (#848.4): '..' → '.', '../..' → '..'
    fixedContents = fixedContents.replace(
      /((?:import|export)[^'"]*['"])((?:\.\.\/)*\.\.)(?:(\/)|(?=['"]))/g,
      (match, importPrefix, dotDots, slash) => {
        const count = dotDots.split('/').length;
        const rest = slash ?? '';
        if (count === 1) {
          // '../X' → './X', '..' → '.', '../' → './'
          return `${importPrefix}.${rest}`;
        }
        // '../../X' → '../X', '../../../X' → '../../X', '../..' → '..', etc.
        return `${importPrefix}${Array(count - 1)
          .fill('..')
          .join('/')}${rest}`;
      },
    );
  }

  // fix internal export paths in index files
  // when domain/index.ts moves to domain.objects/index.ts,
  // exports like './objects/User' should become './User'
  if (
    fixedContents &&
    context.relativeFilePath.includes('/domain/') &&
    context.relativeFilePath.endsWith('/index.ts')
  ) {
    fixedContents = fixedContents
      // export * from './objects' → remove (objects dir flattened to root)
      .replace(/export\s+\*\s+from\s+['"]\.\/objects['"];?\n?/g, '')
      // ./objects/Foo → ./Foo
      .replace(/(['"])\.\/objects\//g, '$1./')
      // ../domain/objects/Foo → ../domain.objects/Foo (for cross-references)
      .replace(/(['"])([^'"]*?)\/domain\/objects\//g, '$1$2/domain.objects/')
      // ../domain/Foo → ../domain.objects/Foo
      .replace(/(['"])([^'"]*?)\/domain\//g, '$1$2/domain.objects/');
  }

  // the inner barrel carries the forwards of the outer barrel beside it into the merged barrel (#848.3)
  if (
    fixedContents &&
    /(?:^|\/)domain\/objects\/index\.ts$/.test(context.relativeFilePath)
  ) {
    // the outer barrel yields in this same apply when it runs first, and leaves the forwards it
    // already landed in the merged barrel: carry those too, so this move never drops them
    const landedPath =
      projectRoot && newPath !== context.relativeFilePath
        ? path.join(projectRoot, newPath)
        : null;
    const landed =
      landedPath && existsSync(landedPath)
        ? asCodeLines(readFileSync(landedPath, 'utf-8')).flatMap((line) => {
            const forward = line.match(FORWARD_LINE)?.[1];
            return forward && forward !== './objects' ? [forward] : [];
          })
        : [];
    fixedContents = withForwardsCarried({
      contents: fixedContents,
      forwards: [
        ...readOuterForwardsBesideInner({
          innerRelativeFilePath: context.relativeFilePath,
          projectRoot,
        }),
        ...landed,
      ],
    });
  }

  return {
    contents: fixedContents ?? null,
    relativeFilePath: newPath,
  };
};
