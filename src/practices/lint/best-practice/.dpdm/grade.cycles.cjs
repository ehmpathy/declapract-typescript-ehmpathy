#!/usr/bin/env node
/**
 * .what = grades the cycles dpdm found: a cycle in this repo's own source fails the gate;
 *         a cycle wholly inside a dependency passes, and is listed so its cure can go upstream
 * .why  = a repo can cure only its own code. a cycle that a dependency ships cannot be cured
 *         here, so it must not fail this repo's gate; a cycle an ehmpathy package ships is
 *         named file by file, so its cure goes to that package's repo
 * .note = usage: node .dpdm/grade.cycles.cjs --report <path to dpdm --output json>
 *         exit 0 = no own-source cycle · 1 = the report could not be read · 2 = own-source cycle
 * .note = why a report file sits between dpdm and this grader: dpdm walks, the grader grades, and
 *         neither knows the other's flags. the walk's flags stay in `test:lint:cycles`, where an
 *         adopter reads the gate; the grader reads only dpdm's published `--output` json, so a
 *         report fixture proves each grade with no dpdm run. the command deletes the report before
 *         dpdm runs, so a stale report can never pass a crashed walk
 * .note = assumption: an ehmpathy package publishes `repository` at github `ehmpathy/*`. one that
 *         does not is listed under deps as `repo unknown`: still visible, never named per cycle
 * .note = a module dpdm resolves outside node_modules is own source: a workspace peer, and a
 *         `link:` or `file:` dep at `../`, are graded as own and fail the gate. this fails closed on
 *         purpose: the repo chose to link that source, and no published release stands between them
 */
const fs = require('node:fs');
const path = require('node:path');

/** the github owner whose packages count as ours: their cycles are named for an upstream cure */
const OWNER_OURS = 'ehmpathy';

/**
 * .what = the glyph and exit code each error class carries
 * .why  = the class names who fixes it; glyph and code follow from the class, never chosen per call
 */
const ERROR_CLASSES = {
  ConstraintError: { glyph: '✋', code: 2 }, // the caller fixes it
  MalfunctionError: { glyph: '💥', code: 1 }, // the run broke
};

/**
 * .what = a branch glyph: the last child closes the trunk
 * .why  = one rule for every treestruct branch, in the tree and in the error blocks alike
 */
const asBranch = (input) => (input.index === input.total - 1 ? '└─' : '├─');

/**
 * .what = a refusal a leaf raises: its class, message, and treestruct branches
 * .why  = a leaf throws, never exits; only `main` prints a refusal and picks the exit code, so each
 *         leaf stays a plain function a caller can reuse
 */
class GradeError extends Error {
  constructor(input) {
    super(input.message);
    this.kind = input.kind;
    this.branches = input.branches;
  }
}

/**
 * .what = prints an error block to stderr and exits with its class's code
 * .why  = every refusal opens with its qualified class and names the fix
 */
const exitWithError = (input) => {
  const { glyph, code } = ERROR_CLASSES[input.kind];
  const lines = [
    `${glyph} ${input.kind}: ${input.message}`,
    ...input.branches.map(
      (branch, index) =>
        `   ${asBranch({ index, total: input.branches.length })} ${branch}`,
    ),
  ];
  process.stderr.write(`${lines.join('\n')}\n`);
  process.exit(code);
};

/**
 * .what = the absolute report path from `--report <path>`
 * .why  = every error names the report by its absolute path, so a cicd log reader can find it
 */
const getOneReportPath = (input) => {
  const index = input.argv.indexOf('--report');
  const value = index > -1 ? input.argv[index + 1] : undefined;
  if (!value)
    throw new GradeError({
      kind: 'ConstraintError',
      message: 'no --report path supplied',
      branches: [
        'usage: node .dpdm/grade.cycles.cjs --report <path>',
        'fix: pass the path dpdm wrote via --output',
      ],
    });
  return path.isAbsolute(value) ? value : path.join(process.cwd(), value);
};

/**
 * .what = the json kind of a parsed value: null, array, object, string, number, or boolean
 * .why  = `typeof` calls both null and an array `object`, which would mislead the error a reader sees
 */
const asJsonKind = (input) => {
  if (input.value === null) return 'null';
  if (Array.isArray(input.value)) return 'array';
  return typeof input.value;
};

/**
 * .what = the text of a file the grader must read, or a MalfunctionError that names it
 * .why  = a path that is a dir, or one this process cannot read, must fail loud and name the
 *         file, as an unparseable one does, never crash with a bare node stack
 */
const getOneFileText = (input) => {
  try {
    return fs.readFileSync(input.filePath, 'utf8');
  } catch (error) {
    if (!(error && typeof error.code === 'string')) throw error;
    throw new GradeError({
      kind: 'MalfunctionError',
      message: `the ${input.label} could not be read`,
      branches: [
        `${input.branch}: ${input.filePath}`,
        `why: ${error.message}`, // node's fs message opens with its code, e.g. `EISDIR: …`
        input.fix,
      ],
    });
  }
};

/**
 * .what = the cycles listed in dpdm's json report
 * .why  = an absent or misshaped report must fail closed; a silent pass would void the gate
 */
const getAllCyclesFromReport = (input) => {
  // fail closed if dpdm wrote no report
  if (!fs.existsSync(input.reportPath))
    throw new GradeError({
      kind: 'MalfunctionError',
      message: 'dpdm left no cycle report',
      branches: [
        `report: ${input.reportPath}`,
        'why: the check cannot pass a run it cannot read',
        'fix: rerun `npm run test:lint:cycles` and read the dpdm output above it',
      ],
    });

  // fail closed if the report cannot be read, or is not json
  const text = getOneFileText({
    filePath: input.reportPath,
    label: 'dpdm cycle report',
    branch: 'report',
    fix: 'fix: rerun `npm run test:lint:cycles` and read the dpdm output above it',
  });
  const report = (() => {
    try {
      return JSON.parse(text);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      throw new GradeError({
        kind: 'MalfunctionError',
        message: 'the dpdm cycle report is not json',
        branches: [
          `report: ${input.reportPath}`,
          `why: ${error.message}`,
          'fix: rerun `npm run test:lint:cycles` and read the dpdm output above it',
        ],
      });
    }
  })();

  // fail closed if the report has no cycle list
  const isObject =
    typeof report === 'object' && report !== null && !Array.isArray(report);
  const circulars = isObject ? report.circulars : undefined;
  if (!Array.isArray(circulars))
    throw new GradeError({
      kind: 'MalfunctionError',
      message: 'the dpdm cycle report has no `circulars` list',
      branches: [
        `report: ${input.reportPath}`,
        isObject
          ? `keys: ${Object.keys(report).join(', ') || '(none)'}`
          : `kind: ${asJsonKind({ value: report })}, not an object`,
        'why: dpdm --output writes { entries, tree, circulars }; another shape means dpdm changed',
        'fix: pin dpdm to the version in the lint practice, then rerun',
      ],
    });
  return circulars;
};

/**
 * .what = a cycle's members rotated to start at the least path, order kept
 * .why  = dpdm starts each cycle at whichever member its walk met first, which shifts run to run;
 *         one start makes each cycle print, and group, the same way every run
 */
const asRotatedToLeast = (input) => {
  const least = [...input.ids].sort()[0];
  const index = input.ids.indexOf(least);
  return [...input.ids.slice(index), ...input.ids.slice(0, index)];
};

/**
 * .what = where a module lives: its package root and its path inside that package; null for own source
 * .why  = a dep is named by the last `node_modules/<name>` (or `<@scope>/<name>`) segment of its path,
 *         true for npm, yarn, and pnpm (`node_modules/.pnpm/<pkg>@<v>/node_modules/<pkg>/…`)
 */
const asModuleHome = (input) => {
  const marker = 'node_modules/';
  const index = input.id.lastIndexOf(marker);
  if (index < 0) return null;
  if (index > 0 && input.id[index - 1] !== '/') return null;
  const rest = input.id.slice(index + marker.length).split('/');
  const nameParts = rest[0].startsWith('@') ? rest.slice(0, 2) : rest.slice(0, 1);
  return {
    root: input.id.slice(0, index + marker.length) + nameParts.join('/'),
    inner: rest.slice(nameParts.length).join('/'),
  };
};

/**
 * .what = the raw url string of a package.json `repository` field, or null
 * .why  = npm allows the field as a bare string or as `{ type, url }`; both carry the same url
 */
const asRepositoryUrl = (input) => {
  if (typeof input.repository === 'string') return input.repository;
  if (input.repository && typeof input.repository.url === 'string')
    return input.repository.url;
  return null;
};

/**
 * .what = the github `owner/repo` a package.json `repository` field points to, or null
 * .why  = the owner decides whether a dep's cycle is ours to cure upstream
 */
const asGithubRepo = (input) => {
  const raw = asRepositoryUrl({ repository: input.repository });
  if (!raw) return null;
  const fromUrl = /github\.com[/:]([^/]+)\/([^/#?]+?)(?:\.git)?(?:[/#?]|$)/.exec(raw);
  if (fromUrl) return `${fromUrl[1]}/${fromUrl[2]}`;
  const fromShorthand = /^(?:github:)?([\w.-]+)\/([\w.-]+)$/.exec(raw);
  if (fromShorthand) return `${fromShorthand[1]}/${fromShorthand[2]}`;
  return null;
};

/**
 * .what = the parsed package.json at a path, or an empty object when absent
 * .why  = a corrupt manifest must fail loud and name its path, never crash with a bare stack
 */
const getOneManifest = (input) => {
  if (!fs.existsSync(input.manifestPath)) return {};
  const text = getOneFileText({
    filePath: input.manifestPath,
    label: 'dep package.json',
    branch: 'manifest',
    fix: 'fix: reinstall deps (e.g. `pnpm install --force`), then rerun',
  });
  try {
    return JSON.parse(text);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new GradeError({
      kind: 'MalfunctionError',
      message: 'a dep package.json is not json',
      branches: [
        `manifest: ${input.manifestPath}`,
        `why: ${error.message}`,
        'fix: reinstall deps (e.g. `pnpm install --force`), then rerun',
      ],
    });
  }
};

/**
 * .what = a dep package's name, version, and github repo, read from its own package.json
 * .why  = the name and version label the package; the repo says where its cure goes
 */
const getOnePackage = (input) => {
  const manifestPath = path.join(input.root, 'package.json');
  const manifest = getOneManifest({ manifestPath });
  return {
    root: input.root,
    name: typeof manifest.name === 'string' ? manifest.name : path.basename(input.root),
    version: typeof manifest.version === 'string' ? manifest.version : 'unknown',
    repo: asGithubRepo({ repository: manifest.repository }),
  };
};

/**
 * .what = each dep package the cycles name, read once, keyed by its root
 * .why  = the one disk read of placement; all else in placement is pure
 */
const getAllPackagesByRoot = (input) =>
  Object.fromEntries(input.roots.map((root) => [root, getOnePackage({ root })]));

/**
 * .what = whether a dep package is ours: its github owner is `OWNER_OURS`
 * .why  = the one home of the ownership policy; an ours cycle is named for an upstream cure
 */
const isOurs = (input) =>
  input.pkg.repo !== null && input.pkg.repo.split('/')[0].toLowerCase() === OWNER_OURS;

/**
 * .what = each cycle rotated to its least path, with each member's home (null for own source)
 * .why  = placement reads homes; one rotation makes each cycle print and group the same every run
 */
const asHomedCycles = (input) =>
  input.cycles.map((cycle) => {
    const ids = asRotatedToLeast({ ids: [...cycle] });
    return { ids, homes: ids.map((id) => asModuleHome({ id })) };
  });

/**
 * .what = the distinct dep package roots the homed cycles name
 * .why  = each dep package.json is read once, however many cycles pass through it
 */
const asPackageRoots = (input) => [
  ...new Set(
    input.cyclesHomed.flatMap((cycle) =>
      cycle.homes.filter((home) => home !== null).map((home) => home.root),
    ),
  ),
];

/**
 * .what = each cycle placed: own source, or dep / upstream with each member's package + inner path
 * .why  = a cycle with any member outside node_modules is own source; else every member is in a dep,
 *         and a cycle that touches any ours package goes upstream
 */
const asPlacedCycles = (input) =>
  input.cyclesHomed.map((cycle) => {
    if (cycle.homes.some((home) => home === null)) return { kind: 'own', ids: cycle.ids };
    const members = cycle.homes.map((home) => {
      const pkg = input.packagesByRoot[home.root];
      return { pkg: { ...pkg, isOurs: isOurs({ pkg }) }, inner: home.inner };
    });
    const ours = members.find((member) => member.pkg.isOurs);
    return {
      kind: ours ? 'upstream' : 'dep',
      lead: ours ? ours.pkg : members[0].pkg,
      members,
    };
  });

/**
 * .what = the cycles placed in own source
 * .why  = the gate's verdict reads these alone; the renderer never decides the exit
 */
const asOwnCycles = (input) => input.placed.filter((cycle) => cycle.kind === 'own');

/**
 * .what = whether an own cycle runs through a package linked from outside this repo (`../`)
 * .why  = such a loop is own by placement, but its cure sits in the linked package
 */
const isLinkedFromOutside = (input) => input.cycle.ids.some((id) => id.startsWith('../'));

/**
 * .what = a count with its noun, singular or plural
 * .why  = `1 cycle` and `2 cycles` read as a human writes them
 */
const asCount = (input) => `${input.count} ${input.count === 1 ? 'cycle' : 'cycles'}`;

/**
 * .what = the cue after the upstream count: that it does not gate, and where its cure goes
 * .why  = the src and deps lines each say whether they gate, so the upstream line says so too;
 *         `cure it there` and `cure them there` take the number the count takes
 */
const asUpstreamCue = (input) => {
  if (input.count === 0) return '';
  return input.count === 1 ? ', not graded, cure it there' : ', not graded, cure them there';
};

/**
 * .what = one cycle as a line: its members in order, the first repeated at the end
 * .why  = dpdm lists members only; the closed loop reads as a loop
 */
const asCycleLine = (input) => [...input.labels, input.labels[0]].join(' → ');

/**
 * .what = a package's label: name@version · owner/repo
 * .why  = the version pins which release carries the cycle; the repo says where to file the cure
 */
const asPackageLabel = (input) =>
  `${input.pkg.name}@${input.pkg.version} · ${input.pkg.repo ?? 'repo unknown'}`;

/**
 * .what = the dep cycles grouped by their lead package, in first-seen order
 * .why  = each package's cure goes to one repo, so its cycles read together under one line
 */
const asGroupsByLead = (input) =>
  input.cycles.reduce((groups, cycle) => {
    const found = groups.find((group) => group.pkg.root === cycle.lead.root);
    if (!found) return [...groups, { pkg: cycle.lead, cycles: [cycle] }];
    return groups.map((group) =>
      group === found ? { ...group, cycles: [...group.cycles, cycle] } : group,
    );
  }, []);

/**
 * .what = the label of one member of an upstream cycle: its inner path, or its package + inner path
 * .why  = a cycle wholly inside the lead package reads as that maintainer's own paths; a cycle that
 *         spans packages names the package on every hop, so no hop is left without its owner
 */
const asMemberLabel = (input) =>
  input.isOnePackage ? input.member.inner : `${input.member.pkg.name}/${input.member.inner}`;

/**
 * .what = whether every member of a cycle sits in one package
 * .why  = only then may its hops drop the package name the line above already gives
 */
const isOnePackageCycle = (input) =>
  new Set(input.cycle.members.map((member) => member.pkg.root)).size === 1;

/**
 * .what = the names of the other ehmpathy packages a cycle spans, beyond its lead
 * .why  = a cycle across two of our packages is listed once; `also in` tells the second maintainer
 */
const asOtherOursNames = (input) => [
  ...new Set(
    input.cycle.members
      .filter((member) => member.pkg.isOurs && member.pkg.root !== input.lead.root)
      .map((member) => member.pkg.name),
  ),
];

/**
 * .what = the treestruct lines for the src, deps, and upstream sections
 * .why  = one scan tells a reader which cycles are theirs, which are counted, and which go upstream
 */
const asTreeLines = (input) => {
  const own = asOwnCycles({ placed: input.placed });
  const deps = input.placed.filter((cycle) => cycle.kind === 'dep');
  const upstream = input.placed.filter((cycle) => cycle.kind === 'upstream');
  const depGroups = asGroupsByLead({ cycles: deps });
  const upstreamGroups = asGroupsByLead({ cycles: upstream });

  // src section
  const srcLines = [
    `   ├─ src: ${asCount({ count: own.length })}${own.length ? ', graded' : ''}`,
    ...own.map(
      (cycle, index) =>
        `   │  ${asBranch({ index, total: own.length })} ${asCycleLine({ labels: cycle.ids })}${isLinkedFromOutside({ cycle }) ? ' · linked from outside this repo' : ''}`,
    ),
  ];

  // deps section
  const depLines = [
    `   ├─ deps: ${asCount({ count: deps.length })}${deps.length ? ', not graded' : ''}`,
    ...depGroups.map(
      (group, index) =>
        `   │  ${asBranch({ index, total: depGroups.length })} ${asPackageLabel({ pkg: group.pkg })} · ${asCount({ count: group.cycles.length })}`,
    ),
  ];

  // upstream section
  const upstreamLines = [
    `   └─ upstream: ${asCount({ count: upstream.length })} in ehmpathy packages${asUpstreamCue({ count: upstream.length })}`,
    ...upstreamGroups.flatMap((group, groupIndex) => {
      const trunk = groupIndex === upstreamGroups.length - 1 ? '   ' : '│  ';
      return [
        `      ${asBranch({ index: groupIndex, total: upstreamGroups.length })} ${asPackageLabel({ pkg: group.pkg })} · ${asCount({ count: group.cycles.length })}`,
        ...group.cycles.map((cycle, cycleIndex) => {
          const others = asOtherOursNames({ cycle, lead: group.pkg });
          const isOnePackage = isOnePackageCycle({ cycle });
          const line = asCycleLine({
            labels: cycle.members.map((member) => asMemberLabel({ member, isOnePackage })),
          });
          const suffix = others.length ? ` · also in: ${others.join(', ')}` : '';
          return `      ${trunk}${asBranch({ index: cycleIndex, total: group.cycles.length })} ${line}${suffix}`;
        }),
      ];
    }),
  ];

  return [...srcLines, ...depLines, ...upstreamLines];
};

/**
 * .what = the refusal for own-source cycles: each loop, why it is this repo's, and the fix
 * .why  = the error reads alone when the tree above it scrolls off a cicd log; a loop through a
 *         package linked from outside the repo names where its cure sits
 */
const asOwnCycleRefusal = (input) => ({
  kind: 'ConstraintError',
  message: asOwnCycleHeadline({ own: input.own }),
  branches: [
    ...input.own.map((cycle) =>
      isLinkedFromOutside({ cycle })
        ? `loop: ${asCycleLine({ labels: cycle.ids })} · in a package linked from outside this repo; cure it there, or unlink it`
        : `loop: ${asCycleLine({ labels: cycle.ids })}`,
    ),
    "why: a cycle in this repo's source tree, or in a package it links, is this repo's to cure; a cycle inside a dep is not",
    input.own.some((cycle) => isLinkedFromOutside({ cycle }))
      ? 'fix: break each loop, e.g. move the shared piece into a module both import; or unlink the package the loop runs through'
      : 'fix: break each loop, e.g. move the shared piece into a module both import',
  ],
});

/**
 * .what = the headline of the own-cycle refusal: where the loops sit
 * .why  = a loop that runs only through a package linked from outside the repo is not in this
 *         repo's own source tree, so the headline names the linked package, not the source
 */
const asOwnCycleHeadline = (input) => {
  const linked = input.own.filter((cycle) => isLinkedFromOutside({ cycle }));
  if (linked.length === input.own.length)
    return `${asCount({ count: input.own.length })} in a package this repo links from outside`;
  if (linked.length === 0) return `${asCount({ count: input.own.length })} in this repo's own source`;
  return `${asCount({ count: input.own.length })} in this repo's own source and the packages it links`;
};

/**
 * .what = the vibe line atop the tree
 * .why  = a pass that still lists ehmpathy cycles carries a to-do; its vibe says so, so a reader
 *         who skims the log sees the note beside the pass
 */
const asVibe = (input) => {
  if (input.own.length) return '🐢 bummer dude...';
  if (input.placed.some((cycle) => cycle.kind === 'upstream'))
    return '🐢 righteous, with a note for upstream';
  return '🐢 righteous!';
};

/**
 * .what = reads the report, prints the graded tree, exits 2 on an own-source cycle
 * .why  = the gate grades only what this repo can cure
 */
const main = () => {
  // read and place the cycles
  const reportPath = getOneReportPath({ argv: process.argv.slice(2) });
  const cycles = getAllCyclesFromReport({ reportPath });
  const cyclesHomed = asHomedCycles({ cycles });
  const packagesByRoot = getAllPackagesByRoot({ roots: asPackageRoots({ cyclesHomed }) });
  const placed = asPlacedCycles({ cyclesHomed, packagesByRoot });
  const own = asOwnCycles({ placed });

  // print the graded tree
  const vibe = asVibe({ own, placed });
  const lines = asTreeLines({ placed });
  process.stdout.write(`${[vibe, '', '🔁 test:lint:cycles', ...lines].join('\n')}\n`);
  if (!own.length) return;

  // fail on own-source cycles
  exitWithError(asOwnCycleRefusal({ own }));
};

/**
 * .what = runs main; a refusal a leaf throws is printed with its class and exit code
 * .why  = leaves throw, never exit; this is the one place a refusal becomes an exit code
 */
try {
  main();
} catch (error) {
  if (!(error instanceof GradeError)) throw error;
  exitWithError(error);
}
