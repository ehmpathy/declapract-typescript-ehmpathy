import { spawnSync } from 'node:child_process';
import { mkdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

/**
 * .what = clamps the shipped cycle grader (`best-practice/.dpdm/grade.cycles.cjs`): a cycle with any
 *         file in own source fails (exit 2); a cycle wholly inside deps passes (exit 0), counted per
 *         third-party package and named file by file per ehmpathy package; an unreadable dpdm report
 *         fails closed (exit 1)
 * .why  = dpdm's own `--exit-code circular:1` failed every repo on cycles its deps ship, which no repo
 *         can cure; the grader must split them by where they live and never pass a run it cannot read
 * .note = the subject is the shipped template, read from __dirname and run by node in a temp repo
 *         that has a dpdm-shaped report and the package.json of each dep the report names. named
 *         for its subject (`rule.require.collocate-clamp-tests`), but it sits at the practice ROOT,
 *         not beside `.dpdm/grade.cycles.cjs`: compile does not strip an `.integration.test.ts`
 *         from `best-practice/` (declapract#109), so a collocated copy would ship to adopters
 * .teeth = make the grader exit 2 on any cycle and case2 goes red; read owner `whodis` as ours and
 *          case4 goes red; drop the rotation and case8 goes red; drop the `/` guard before
 *          `node_modules/` and case9 goes red; make it pass a report with no `circulars` list
 *          and case10 goes red; grade a path outside node_modules as a dep and case11 goes red;
 *          grade a cycle as own only when every member is own (`every` for `some`) and case14 goes red
 */
const graderPath = path.join(__dirname, 'best-practice/.dpdm/grade.cycles.cjs');

const JOI = 'node_modules/.pnpm/joi@17.8.3/node_modules/joi';
const AUTH = 'node_modules/simple-hmackey-auth';
const WAVE = 'node_modules/@ehmpathy/wave-sdk';
const TIDE = 'node_modules/tide-sdk';
const REEF = 'node_modules/reef-utils';
const SURF = 'node_modules/surf-sdk';
const KELP = 'node_modules/kelp-sdk';

/** dep package.json stubs, keyed by their dir in the fixture repo */
const DEP_PACKAGES: Record<string, Record<string, unknown>> = {
  [JOI]: {
    name: 'joi',
    version: '17.8.3',
    repository: 'git://github.com/hapijs/joi.git',
  },
  [AUTH]: {
    name: 'simple-hmackey-auth',
    version: '1.0.3',
    repository: {
      type: 'git',
      url: 'git+https://github.com/whodis/simple-hmackey-auth.git',
    },
  },
  [WAVE]: {
    name: '@ehmpathy/wave-sdk',
    version: '2.1.0',
    repository: 'ehmpathy/wave-sdk',
  },
  [TIDE]: {
    name: 'tide-sdk',
    version: '0.4.0',
    repository: { type: 'git', url: 'https://github.com/ehmpathy/tide-sdk' },
  },
  [REEF]: { name: 'reef-utils', version: '1.2.0' },
  [SURF]: {
    name: 'surf-sdk',
    version: '3.0.1',
    repository: { type: 'git', url: 'git@github.com:ehmpathy/surf-sdk.git' },
  },
  [KELP]: {
    name: 'kelp-sdk',
    version: '0.2.0',
    repository: 'github:ehmpathy/kelp-sdk',
  },
};

/**
 * .what = a temp repo with the dep stubs and, when given, a report file
 * .why  = the grader reads both from its cwd, as it does in an adopter's repo
 */
const genRepoWithReport = (input: {
  slug: string;
  report: string | null;
}): string => {
  const dir = genTempDir({ slug: input.slug });
  Object.entries(DEP_PACKAGES).forEach(([at, manifest]) => {
    mkdirSync(path.join(dir, at), { recursive: true });
    writeFileSync(path.join(dir, at, 'package.json'), JSON.stringify(manifest));
  });
  if (input.report !== null) {
    mkdirSync(path.join(dir, '.temp'), { recursive: true });
    writeFileSync(path.join(dir, '.temp/dpdm.cycles.json'), input.report);
  }
  return dir;
};

/**
 * .what = an output with each given dir replaced by `<tempdir>`
 * .why  = each run gets a fresh temp dir, so an unmasked path would churn the snapshot every run
 */
const asMaskedOutput = (input: { output: string; dirs: string[] }): string =>
  input.dirs.reduce(
    (masked, dir) => masked.split(dir).join('<tempdir>'),
    input.output,
  );

/**
 * .what = runs the grader in a given repo dir, as the shipped command does, with the dir masked
 * .why  = a case that must alter the fixture first (e.g. corrupt one manifest) runs it here
 */
const runGraderIn = (input: {
  dir: string;
  args: string[];
}): { status: number | null; stdout: string; stderr: string } => {
  const run = spawnSync('node', [graderPath, ...input.args], {
    cwd: input.dir,
    env: { ...process.env, FORCE_COLOR: '0' },
    timeout: 30_000, // a stalled grader is killed (status null), never a silent park of the suite
  });
  const dirs = [realpathSync(input.dir), input.dir];
  return {
    status: run.status,
    stdout: asMaskedOutput({ output: String(run.stdout), dirs }),
    stderr: asMaskedOutput({ output: String(run.stderr), dirs }),
  };
};

/**
 * .what = runs the grader in a fresh fixture repo with the given report
 * .why  = most cases vary only the report; this keeps each one a single call
 */
const runGrader = (input: {
  slug: string;
  report: string | null;
  args: string[];
}): { status: number | null; stdout: string; stderr: string } =>
  runGraderIn({ dir: genRepoWithReport(input), args: input.args });

/** the args the shipped command passes */
const ARGS_SHIPPED = ['--report', '.temp/dpdm.cycles.json'];

/**
 * .what = a dpdm-shaped report with the given cycles
 * .why  = the same `{ entries, tree, circulars }` shape dpdm 4.0.1 writes via --output
 */
const asReport = (input: { circulars: string[][] }): string =>
  JSON.stringify({ entries: [], tree: {}, circulars: input.circulars });

describe('lint grade.cycles.cjs grades dpdm cycles by where they live', () => {
  given('[case1] a report with one own-source cycle and one third-party dep cycle', () => {
    when('[t0] the report is graded', () => {
      const result = useBeforeAll(async () =>
        runGrader({
          slug: 'grade-cycles-case1',
          args: ARGS_SHIPPED,
          report: asReport({
            circulars: [
              ['src/logic/a.ts', 'src/logic/b.ts'],
              [`${JOI}/lib/index.js`, `${JOI}/lib/schemas.js`],
            ],
          }),
        }),
      );

      then('it exits 2', () => {
        expect(result.status).toEqual(2);
      });

      then('the own cycle is graded, closed back to its first file', () => {
        expect(result.stdout).toContain('src: 1 cycle, graded');
        expect(result.stdout).toContain(
          'src/logic/a.ts → src/logic/b.ts → src/logic/a.ts',
        );
      });

      then('the dep cycle is listed, not graded', () => {
        expect(result.stdout).toContain('deps: 1 cycle, not graded');
      });

      then('stderr names the class and the fix', () => {
        expect(result.stderr).toContain(
          "✋ ConstraintError: 1 cycle in this repo's own source",
        );
        expect(result.stderr).toContain('fix: break each loop');
      });

      then('stderr restates the own loop, so it reads alone when the tree scrolls off', () => {
        expect(result.stderr).toContain(
          'loop: src/logic/a.ts → src/logic/b.ts → src/logic/a.ts',
        );
        expect(result.stderr).not.toContain('joi');
        expect(result.stderr).not.toContain('linked from outside');
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });
  });

  given('[case2] a report with only third-party dep cycles', () => {
    when('[t0] the report is graded', () => {
      const result = useBeforeAll(async () =>
        runGrader({
          slug: 'grade-cycles-case2',
          args: ARGS_SHIPPED,
          report: asReport({
            circulars: [
              [`${JOI}/lib/index.js`, `${JOI}/lib/schemas.js`],
              [`${JOI}/lib/base.js`, `${JOI}/lib/ref.js`, `${JOI}/lib/types/any.js`],
              [`${AUTH}/dist/index.js`, `${AUTH}/dist/sign.js`],
            ],
          }),
        }),
      );

      then('it exits 0 with no stderr', () => {
        expect(result.status).toEqual(0);
        expect(result.stderr).toEqual('');
      });

      then('each package is counted with its version and repo', () => {
        expect(result.stdout).toContain('deps: 3 cycles, not graded');
        expect(result.stdout).toContain('joi@17.8.3 · hapijs/joi · 2 cycles');
        expect(result.stdout).toContain(
          'simple-hmackey-auth@1.0.3 · whodis/simple-hmackey-auth · 1 cycle',
        );
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });
  });

  given('[case3] a report with a cycle wholly inside an ehmpathy package', () => {
    when('[t0] the report is graded', () => {
      const result = useBeforeAll(async () =>
        runGrader({
          slug: 'grade-cycles-case3',
          args: ARGS_SHIPPED,
          report: asReport({
            circulars: [[`${WAVE}/dist/index.js`, `${WAVE}/dist/swell.js`]],
          }),
        }),
      );

      then('it exits 0', () => {
        expect(result.status).toEqual(0);
      });

      then('the cycle is named file by file under the package, for an upstream cure', () => {
        expect(result.stdout).toContain(
          'upstream: 1 cycle in ehmpathy packages, not graded, cure it there',
        );
        expect(result.stdout).toContain(
          '@ehmpathy/wave-sdk@2.1.0 · ehmpathy/wave-sdk · 1 cycle',
        );
        expect(result.stdout).toContain(
          'dist/index.js → dist/swell.js → dist/index.js',
        );
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });
  });

  given('[case4] a cycle inside a whodis-owned package', () => {
    when('[t0] the report is graded', () => {
      const result = useBeforeAll(async () =>
        runGrader({
          slug: 'grade-cycles-case4',
          args: ARGS_SHIPPED,
          report: asReport({
            circulars: [[`${AUTH}/dist/index.js`, `${AUTH}/dist/sign.js`]],
          }),
        }),
      );

      then('it counts as third party, never upstream', () => {
        expect(result.status).toEqual(0);
        expect(result.stdout).toContain('deps: 1 cycle, not graded');
        expect(result.stdout).toContain('upstream: 0 cycles in ehmpathy packages');
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });
  });

  given('[case5] dep cycles that span packages', () => {
    when('[t0] the report is graded', () => {
      const result = useBeforeAll(async () =>
        runGrader({
          slug: 'grade-cycles-case5',
          args: ARGS_SHIPPED,
          report: asReport({
            circulars: [
              // ehmpathy + third party: ours leads, though the third party is first
              [`${JOI}/lib/index.js`, `${WAVE}/dist/index.js`],
              // two ehmpathy packages: the first leads, the other is named
              [`${WAVE}/dist/index.js`, `${TIDE}/dist/index.js`],
              // two third-party packages: the package of the least path leads, whatever dpdm's start
              [`${AUTH}/dist/index.js`, `${JOI}/lib/index.js`],
            ],
          }),
        }),
      );

      then('it exits 0', () => {
        expect(result.status).toEqual(0);
      });

      then('a cycle that touches an ehmpathy package is upstream, under that package', () => {
        expect(result.stdout).toContain('upstream: 2 cycles in ehmpathy packages');
        expect(result.stdout).toContain(
          '@ehmpathy/wave-sdk@2.1.0 · ehmpathy/wave-sdk · 2 cycles',
        );
        expect(result.stdout).toContain(
          'joi/lib/index.js → @ehmpathy/wave-sdk/dist/index.js → joi/lib/index.js',
        );
      });

      then('a second ehmpathy package in the cycle is named via also in', () => {
        expect(result.stdout).toContain(
          '@ehmpathy/wave-sdk/dist/index.js → tide-sdk/dist/index.js → @ehmpathy/wave-sdk/dist/index.js · also in: tide-sdk',
        );
      });

      then('a pass that lists upstream cycles says so in its vibe', () => {
        expect(result.stdout.split('\n')[0]).toEqual(
          '🐢 righteous, with a note for upstream',
        );
      });

      then('a two-third-party cycle counts under the package of its least path', () => {
        expect(result.stdout).toContain('joi@17.8.3 · hapijs/joi · 1 cycle');
        expect(result.stdout).not.toContain('simple-hmackey-auth');
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });
  });

  given('[case6] a cycle inside a dep with no repository field', () => {
    when('[t0] the report is graded', () => {
      const result = useBeforeAll(async () =>
        runGrader({
          slug: 'grade-cycles-case6',
          args: ARGS_SHIPPED,
          report: asReport({ circulars: [[`${REEF}/a.js`, `${REEF}/b.js`]] }),
        }),
      );

      then('it is counted as third party, repo unknown', () => {
        expect(result.status).toEqual(0);
        expect(result.stdout).toContain('reef-utils@1.2.0 · repo unknown · 1 cycle');
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });
  });

  given('[case7] a report with no cycles', () => {
    when('[t0] the report is graded', () => {
      const result = useBeforeAll(async () =>
        runGrader({
          slug: 'grade-cycles-case7',
          args: ARGS_SHIPPED,
          report: asReport({ circulars: [] }),
        }),
      );

      then('it exits 0 with every section at zero', () => {
        expect(result.status).toEqual(0);
        expect(result.stdout).toContain('src: 0 cycles');
        expect(result.stdout).toContain('deps: 0 cycles');
        expect(result.stdout).toContain('upstream: 0 cycles in ehmpathy packages');
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });
  });

  given('[case8] one own-source cycle, reported from two different starts', () => {
    when('[t0] the report is graded from each start', () => {
      const results = useBeforeAll(async () => ({
        fromA: runGrader({
          slug: 'grade-cycles-case8-a',
          args: ARGS_SHIPPED,
          report: asReport({ circulars: [['src/a.ts', 'src/b.ts', 'src/c.ts']] }),
        }),
        fromC: runGrader({
          slug: 'grade-cycles-case8-c',
          args: ARGS_SHIPPED,
          report: asReport({ circulars: [['src/c.ts', 'src/a.ts', 'src/b.ts']] }),
        }),
      }));

      then('both print the cycle from its least path, in its own order', () => {
        expect(results.fromA.stdout).toContain(
          'src/a.ts → src/b.ts → src/c.ts → src/a.ts',
        );
        expect(results.fromC.stdout).toEqual(results.fromA.stdout);
      });

      then('the output matches snapshot', () => {
        expect(results.fromA).toMatchSnapshot();
      });
    });
  });

  given('[case9] the edges of how a path and a repository are read', () => {
    when('[t0] the report is graded', () => {
      const result = useBeforeAll(async () =>
        runGrader({
          slug: 'grade-cycles-case9-edges',
          args: ARGS_SHIPPED,
          report: asReport({
            circulars: [
              // a dir whose name merely ends in node_modules is still own source
              ['src/not_node_modules/a.ts', 'src/not_node_modules/b.ts'],
              // an ssh repository url
              [`${SURF}/dist/a.js`, `${SURF}/dist/b.js`],
              // a `github:` shorthand repository
              [`${KELP}/dist/a.js`, `${KELP}/dist/b.js`],
            ],
          }),
        }),
      );

      then('a path under a dir named *_node_modules is graded as own source', () => {
        expect(result.stdout).toContain('src: 1 cycle, graded');
        expect(result.status).toEqual(2);
      });

      then('an ssh url and a github: shorthand both read as owner ehmpathy', () => {
        expect(result.stdout).toContain('surf-sdk@3.0.1 · ehmpathy/surf-sdk · 1 cycle');
        expect(result.stdout).toContain('kelp-sdk@0.2.0 · ehmpathy/kelp-sdk · 1 cycle');
        expect(result.stdout).toContain('upstream: 2 cycles in ehmpathy packages');
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });
  });

  given('[case10] a report the grader cannot read', () => {
    when('[t0] the report is absent', () => {
      const result = useBeforeAll(async () =>
        runGrader({
          slug: 'grade-cycles-case10-absent',
          args: ARGS_SHIPPED,
          report: null,
        }),
      );

      then('it fails closed with exit 1 and names the path', () => {
        expect(result.status).toEqual(1);
        expect(result.stderr).toContain(
          '💥 MalfunctionError: dpdm left no cycle report',
        );
        expect(result.stderr).toContain(
          'report: <tempdir>/.temp/dpdm.cycles.json',
        );
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });

    when('[t1] the report is not json', () => {
      const result = useBeforeAll(async () =>
        runGrader({
          slug: 'grade-cycles-case10-garbled',
          args: ARGS_SHIPPED,
          report: '{ "circulars": [',
        }),
      );

      then('it fails closed with exit 1', () => {
        expect(result.status).toEqual(1);
        expect(result.stderr).toContain(
          '💥 MalfunctionError: the dpdm cycle report is not json',
        );
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });

    when('[t2] the report has no circulars list', () => {
      const result = useBeforeAll(async () =>
        runGrader({
          slug: 'grade-cycles-case10-shape',
          args: ARGS_SHIPPED,
          report: JSON.stringify({ entries: [], tree: {} }),
        }),
      );

      then('it fails closed with exit 1 and lists the keys it found', () => {
        expect(result.status).toEqual(1);
        expect(result.stderr).toContain(
          '💥 MalfunctionError: the dpdm cycle report has no `circulars` list',
        );
        expect(result.stderr).toContain('keys: entries, tree');
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });

    when('[t3] the report is json, but an array, not an object', () => {
      const result = useBeforeAll(async () =>
        runGrader({
          slug: 'grade-cycles-case10-array',
          args: ARGS_SHIPPED,
          report: '[]',
        }),
      );

      then('it fails closed with exit 1 and names the kind it found', () => {
        expect(result.status).toEqual(1);
        expect(result.stderr).toContain('kind: array, not an object');
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });

    when('[t4] a dep package.json the report names is not json', () => {
      const result = useBeforeAll(async () => {
        const dir = genRepoWithReport({
          slug: 'grade-cycles-case10-manifest',
          report: asReport({ circulars: [[`${REEF}/a.js`, `${REEF}/b.js`]] }),
        });
        writeFileSync(path.join(dir, REEF, 'package.json'), '{ "name": ');
        return runGraderIn({ dir, args: ARGS_SHIPPED });
      });

      then('it fails closed with exit 1 and names the manifest', () => {
        expect(result.status).toEqual(1);
        expect(result.stderr).toContain(
          '💥 MalfunctionError: a dep package.json is not json',
        );
        expect(result.stderr).toContain(
          `manifest: ${REEF}/package.json`,
        );
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });

    when('[t6] the report path is a dir, not a file', () => {
      const result = useBeforeAll(async () => {
        const dir = genRepoWithReport({ slug: 'grade-cycles-case10-report-dir', report: null });
        mkdirSync(path.join(dir, '.temp/dpdm.cycles.json'), { recursive: true });
        return runGraderIn({ dir, args: ARGS_SHIPPED });
      });

      then('it fails closed with exit 1, names the report and the fs fault, never a raw stack', () => {
        expect(result.status).toEqual(1);
        expect(result.stderr).toContain(
          '💥 MalfunctionError: the dpdm cycle report could not be read',
        );
        expect(result.stderr).toContain('report: <tempdir>/.temp/dpdm.cycles.json');
        expect(result.stderr).toContain('why: EISDIR');
        expect(result.stderr).not.toContain('    at ');
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });

    when('[t7] a dep package.json the report names is a dir, not a file', () => {
      const result = useBeforeAll(async () => {
        const dir = genRepoWithReport({
          slug: 'grade-cycles-case10-manifest-dir',
          report: asReport({ circulars: [[`${REEF}/a.js`, `${REEF}/b.js`]] }),
        });
        rmSync(path.join(dir, REEF, 'package.json'));
        mkdirSync(path.join(dir, REEF, 'package.json'));
        return runGraderIn({ dir, args: ARGS_SHIPPED });
      });

      then('it fails closed with exit 1, names the manifest and the fs fault, never a raw stack', () => {
        expect(result.status).toEqual(1);
        expect(result.stderr).toContain(
          '💥 MalfunctionError: the dep package.json could not be read',
        );
        expect(result.stderr).toContain(`manifest: ${REEF}/package.json`);
        expect(result.stderr).toContain('why: EISDIR');
        expect(result.stderr).not.toContain('    at ');
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });

    when('[t5] no --report path is supplied', () => {
      const result = useBeforeAll(async () =>
        runGrader({ slug: 'grade-cycles-case10-args', args: [], report: null }),
      );

      then('it exits 2 and names the usage', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain(
          '✋ ConstraintError: no --report path supplied',
        );
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });
  });

  // a `link:` / `file:` dep, or a workspace peer, resolves to its realpath, outside node_modules
  given('[case11] a cycle in a linked package that sits outside node_modules', () => {
    when('[t0] the package sits beside the repo (`link:../peer-pkg`)', () => {
      const result = useBeforeAll(async () =>
        runGrader({
          slug: 'grade-cycles-case11-peer-pkg',
          args: ARGS_SHIPPED,
          report: asReport({
            circulars: [['../peer-pkg/src/a.ts', '../peer-pkg/src/b.ts']],
          }),
        }),
      );

      then('it is graded as own source and fails the gate, on purpose', () => {
        expect(result.status).toEqual(2);
        expect(result.stdout).toContain('src: 1 cycle, graded');
        expect(result.stderr).toContain(
          'loop: ../peer-pkg/src/a.ts → ../peer-pkg/src/b.ts → ../peer-pkg/src/a.ts',
        );
      });

      then('the loop names where its cure sits: the linked package', () => {
        expect(result.stderr).toContain(
          '· in a package linked from outside this repo; cure it there, or unlink it',
        );
      });

      then('the headline names the linked package, and the fix offers to unlink it', () => {
        expect(result.stderr).toContain(
          '✋ ConstraintError: 1 cycle in a package this repo links from outside',
        );
        expect(result.stderr).not.toContain("this repo's own source");
        expect(result.stderr).toContain('or unlink the package the loop runs through');
      });

      then('the tree marks the loop as linked too, so stdout alone says why it is graded', () => {
        expect(result.stdout).toContain(
          '../peer-pkg/src/a.ts → ../peer-pkg/src/b.ts → ../peer-pkg/src/a.ts · linked from outside this repo',
        );
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });

    when('[t1] the package is a workspace peer inside the repo', () => {
      const result = useBeforeAll(async () =>
        runGrader({
          slug: 'grade-cycles-case11-workspace',
          args: ARGS_SHIPPED,
          report: asReport({
            circulars: [['packages/foo/src/a.ts', 'packages/foo/src/b.ts']],
          }),
        }),
      );

      then('it is graded as own source and fails the gate', () => {
        expect(result.status).toEqual(2);
        expect(result.stdout).toContain('src: 1 cycle, graded');
      });

      then('the loop carries no linked-package note: the cure sits in this repo', () => {
        expect(result.stderr).toContain(
          'loop: packages/foo/src/a.ts → packages/foo/src/b.ts → packages/foo/src/a.ts',
        );
        expect(result.stderr).not.toContain('linked from outside');
        expect(result.stdout).not.toContain('linked from outside');
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });
  });

  // the case=5 [t3] render: a crew's own loop fails the gate while an ehmpathy dep cycle rides along
  given('[case12] one own-source cycle beside two ehmpathy dep cycles', () => {
    when('[t0] the report is graded', () => {
      const result = useBeforeAll(async () =>
        runGrader({
          slug: 'grade-cycles-case12',
          args: ARGS_SHIPPED,
          report: asReport({
            circulars: [
              ['src/logic/a.ts', 'src/logic/b.ts'],
              [`${WAVE}/dist/index.js`, `${WAVE}/dist/swell.js`],
              [`${TIDE}/dist/ebb.js`, `${TIDE}/dist/flow.js`],
            ],
          }),
        }),
      );

      then('it exits 2 on the own cycle alone', () => {
        expect(result.status).toEqual(2);
        expect(result.stdout).toContain('src: 1 cycle, graded');
        expect(result.stderr).toContain("✋ ConstraintError: 1 cycle in this repo's own source");
        expect(result.stderr).not.toContain('wave-sdk');
      });

      then('the upstream cycles are still named, in the plural cue', () => {
        expect(result.stdout).toContain(
          'upstream: 2 cycles in ehmpathy packages, not graded, cure them there',
        );
        expect(result.stdout).toContain('@ehmpathy/wave-sdk@2.1.0 · ehmpathy/wave-sdk · 1 cycle');
        expect(result.stdout).toContain('tide-sdk@0.4.0 · ehmpathy/tide-sdk · 1 cycle');
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });
  });

  given('[case13] an own-source loop beside a loop through a package linked from outside', () => {
    when('[t0] the report is graded', () => {
      const result = useBeforeAll(async () =>
        runGrader({
          slug: 'grade-cycles-case13',
          args: ARGS_SHIPPED,
          report: asReport({
            circulars: [
              ['src/logic/a.ts', 'src/logic/b.ts'],
              ['../peer-pkg/src/a.ts', '../peer-pkg/src/b.ts'],
            ],
          }),
        }),
      );

      then('it exits 2, and the headline names both places', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain(
          "✋ ConstraintError: 2 cycles in this repo's own source and the packages it links",
        );
      });

      then('only the linked loop carries the linked note', () => {
        expect(result.stderr).toContain(
          'loop: src/logic/a.ts → src/logic/b.ts → src/logic/a.ts\n',
        );
        expect(result.stderr).toContain(
          'loop: ../peer-pkg/src/a.ts → ../peer-pkg/src/b.ts → ../peer-pkg/src/a.ts · in a package linked from outside this repo',
        );
      });

      then('the fix offers to unlink, since one loop runs through a linked package', () => {
        expect(result.stderr).toContain('or unlink the package the loop runs through');
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });
  });

  // a dep that imports back into this repo's source: the loop runs through code the repo owns
  given('[case14] a cycle with one member in own source and one in a dep', () => {
    when('[t0] the report is graded', () => {
      const result = useBeforeAll(async () =>
        runGrader({
          slug: 'grade-cycles-case14',
          args: ARGS_SHIPPED,
          report: asReport({
            circulars: [['src/logic/a.ts', `${JOI}/lib/index.js`]],
          }),
        }),
      );

      then('it is graded as own and fails the gate, since the repo can cure its own half', () => {
        expect(result.status).toEqual(2);
        expect(result.stdout).toContain('src: 1 cycle, graded');
        expect(result.stdout).toContain('deps: 0 cycles');
        expect(result.stderr).toContain(
          // the loop starts at its least path, so the dep's file leads
          `loop: ${JOI}/lib/index.js → src/logic/a.ts → ${JOI}/lib/index.js`,
        );
      });

      then('the output matches snapshot', () => {
        expect(result).toMatchSnapshot();
      });
    });
  });
});
