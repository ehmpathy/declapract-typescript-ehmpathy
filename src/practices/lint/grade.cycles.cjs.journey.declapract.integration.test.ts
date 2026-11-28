import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';

import { executeApply } from 'declapract';
import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

import { asPackageJSON } from '../../utils/asPackageJSON';

// executeApply evaluates the full practice and pnpm installs for real, so widen the jest budget
jest.setTimeout(400_000);

/** a bound on each pnpm or node process, so a stalled registry fails loud instead of a silent hang */
const SPAWN_TIMEOUT_MS = 180_000;

/**
 * .what = the case=5 journey (cell c15), end to end on the output of an apply: a crew on the prior
 *         `test:lint:cycles` upgrades, its gate passes, it adds an own loop and the gate fails with
 *         exit 2, it breaks the loop and the gate passes again
 * .why  = the apply suite proves the files land; the pg-pool suite proves the gate on a copy of the
 *         template's command. only this suite runs the gate an apply itself wrote, through each turn
 *         of the walk a halted crew takes
 * .teeth = drop the grader from `best-practice/.dpdm/` and [t0] goes red: the command refuses with
 *          exit 2 before dpdm walks. restore dpdm's `--exit-code circular:1` and [t1] exits 1, not 2
 */
const templateDir = path.join(__dirname, 'best-practice');
const repoRoot = path.join(__dirname, '../../..');

/**
 * .what = the `test:lint:cycles` an adopter carried before the grader shipped
 */
const COMMAND_PRIOR =
  "EXCL=$(node -p \"(require('yaml').parse(require('fs').readFileSync('.dpdmrc.yaml','utf8'))?.exclude ?? []).join('|')\") && dpdm --no-warning --no-tree --transform --exit-code circular:1 --exclude \"$EXCL\" 'src/**/!(*.test).ts'";

/**
 * .what = the floor version a practice declares for a dep: the arg of `@declapract{check.minVersion('x')}`,
 *         or the declared value itself when it is a plain version
 */
const asFloorVersion = (input: { declared: string }): string =>
  /check\.minVersion\('([^']+)'\)/.exec(input.declared)?.[1] ?? input.declared;

/**
 * .what = the pnpm pin and the typescript floor an adopter of this repo's usecases installs under
 * .why  = dpdm's `--transform` needs typescript, which the typescript practice ships, not lint
 */
const getOneAdopterToolchain = (): { packageManager: string; typescript: string } => {
  const root = asPackageJSON(
    { contents: readFileSync(path.join(repoRoot, 'package.json'), 'utf-8') },
    { practice: 'lint' },
  );
  const typescriptAny = asPackageJSON(
    {
      contents: readFileSync(
        path.join(repoRoot, 'src/practices/typescript-any/best-practice/package.json'),
        'utf-8',
      ),
    },
    { practice: 'typescript-any' },
  );
  const packageManager: unknown = root.packageManager;
  const typescript: unknown =
    typescriptAny.devDependencies?.typescript ?? typescriptAny.dependencies?.typescript;
  if (typeof packageManager !== 'string' || typeof typescript !== 'string')
    throw new ConstraintError('a practice lacks a piece of the adopter toolchain', {
      packageManager,
      typescript,
      hint: 'the root package.json pins packageManager; typescript-any ships typescript',
    });
  return { packageManager, typescript: asFloorVersion({ declared: typescript }) };
};

/**
 * .what = runs one pnpm command in the adopter repo, with the pinned pnpm
 */
const genPnpmRun = (input: {
  dir: string;
  packageManager: string;
  args: string[];
}): { status: number | null; output: string } => {
  const run = spawnSync('npx', ['--yes', '--loglevel=error', input.packageManager, ...input.args], {
    cwd: input.dir,
    env: { ...process.env, CI: 'true', FORCE_COLOR: '0' },
    timeout: SPAWN_TIMEOUT_MS,
  });
  return { status: run.status, output: `${String(run.stdout)}${String(run.stderr)}` };
};

/**
 * .what = the gate's verdict lines, with dpdm's progress, pnpm's exit notice, and the command echo cut
 * .why  = the tree and the refusal are the verdict; the chatter churns with file count, and
 *         lint-cycles-command pins the command text
 */
const asVerdictLines = (input: { output: string }): string[] =>
  input.output
    // biome-ignore lint/suspicious/noControlCharactersInRegex: strips the color codes dpdm emits
    .replace(/\x1b\[[0-9;]*m/g, '')
    .split('\n')
    .map((line) => line.trimEnd())
    .filter((line) => line.length > 0)
    .filter((line) => !/^[-✖] Start analyzing dependencies\.\.\.$/.test(line))
    .filter((line) => !/^✔ \[\d+\/\d+\] Analyze done!$/.test(line))
    .filter((line) => !line.includes('ELIFECYCLE'))
    .filter((line) => !line.startsWith('> '));

/** a third-party dep with a cycle inside its own modules; pinned, so its cycle count never drifts */
const BOTTLENECK_VERSION = '2.19.5';

const LOOP_A = "import { b } from './b';\n\nexport const a = (): number => b() + 1;\n";
const LOOP_B = "import { a } from './a';\n\nexport const b = (): number => (a ? 1 : 0);\n";
const LOOP_B_BROKEN = 'export const b = (): number => 1;\n';

describe('lint practice .dpdm/grade.cycles.cjs, the halted crew journey', () => {
  given('[case1] a crew on the prior test:lint:cycles, with a dep cycle it cannot cure', () => {
    const tempDir = genTempDir({
      slug: 'lint-grader-journey',
      clone: './src/practices/lint/.test/assets/repo-dpdmrc-extant',
      symlink: [{ at: 'declarations', to: './src/.test/assets/lint/declarations' }],
    });
    const scene = useBeforeAll(async () => {
      const toolchain = getOneAdopterToolchain();

      // seed the crew's repo on the prior command, with one src file that imports a dep whose own
      // modules form a cycle (bottleneck, as the lambda usecases hold), which halted it before
      await fs.mkdir(path.join(tempDir, 'src'), { recursive: true });
      await fs.writeFile(
        path.join(tempDir, 'src/index.ts'),
        "import Bottleneck from 'bottleneck';\n\nexport const limiter = new Bottleneck();\n",
      );
      await fs.writeFile(
        path.join(tempDir, 'package.json'),
        `${JSON.stringify(
          {
            name: 'test-project',
            version: '1.0.0',
            private: true,
            packageManager: toolchain.packageManager,
            dependencies: { bottleneck: BOTTLENECK_VERSION },
            devDependencies: { typescript: toolchain.typescript },
            scripts: { 'test:lint:cycles': COMMAND_PRIOR },
          },
          null,
          2,
        )}\n`,
      );

      // upgrade: apply the two files the upgrade owes
      const config = path.join(tempDir, 'declapract.use.yml');
      await executeApply({ config, file: '.dpdm/grade.cycles.cjs' });
      await executeApply({ config, file: 'package.json' });
      const commandApplied: unknown = JSON.parse(
        await fs.readFile(path.join(tempDir, 'package.json'), 'utf-8'),
      ).scripts?.['test:lint:cycles'];
      const commandTemplate: unknown = JSON.parse(
        await fs.readFile(path.join(templateDir, 'package.json'), 'utf-8'),
      ).scripts?.['test:lint:cycles'];

      // install what the apply declared
      const install = genPnpmRun({
        dir: tempDir,
        packageManager: toolchain.packageManager,
        args: ['install', '--ignore-scripts', '--prefer-offline'],
      });
      if (install.status !== 0)
        throw new MalfunctionError('pnpm install failed', {
          status: install.status,
          output: install.output,
          hint: 'read the install output above; a registry or cache fault is the usual cause',
        });
      const gate = () =>
        genPnpmRun({ dir: tempDir, packageManager: toolchain.packageManager, args: ['run', 'test:lint:cycles'] });

      // turn 1: the gate on the upgraded repo
      const clean = gate();

      // turn 2: the crew adds an own loop
      await fs.writeFile(path.join(tempDir, 'src/a.ts'), LOOP_A);
      await fs.writeFile(path.join(tempDir, 'src/b.ts'), LOOP_B);
      const looped = gate();

      // turn 3: the crew breaks the loop
      await fs.writeFile(path.join(tempDir, 'src/b.ts'), LOOP_B_BROKEN);
      const cured = gate();

      return { commandApplied, commandTemplate, clean, looped, cured };
    }, 390_000);

    when('[t0] the crew upgrades via apply and runs the gate', () => {
      then('the apply wrote the shipped command', () => {
        expect(scene.commandApplied).toEqual(scene.commandTemplate);
      });

      then('the gate passes, with zero own cycles and the dep cycle listed, not graded', () => {
        expect(scene.clean.output).toContain('🐢 righteous!');
        expect(scene.clean.output).toContain('src: 0 cycles');
        expect(scene.clean.output).toContain('deps: 1 cycle, not graded');
        expect(scene.clean.output).toContain(`bottleneck@${BOTTLENECK_VERSION} · SGrondin/bottleneck · 1 cycle`);
        expect(scene.clean.status).toEqual(0);
      });

      then('the verdict matches snapshot', () => {
        expect(asVerdictLines(scene.clean)).toMatchSnapshot('journey — upgraded, clean');
      });
    });

    when('[t1] the crew adds a loop in its own src', () => {
      then('the gate fails with exit 2, the loop named, the fix named, the dep cycle still listed', () => {
        expect(scene.looped.output).toContain('src: 1 cycle, graded');
        expect(scene.looped.output).toContain('deps: 1 cycle, not graded');
        expect(scene.looped.output).toContain('loop: src/a.ts → src/b.ts → src/a.ts');
        expect(scene.looped.output).toContain("✋ ConstraintError: 1 cycle in this repo's own source");
        expect(scene.looped.output).toContain('fix: break each loop');
        expect(scene.looped.status).toEqual(2);
      });

      then('the verdict matches snapshot', () => {
        expect(asVerdictLines(scene.looped)).toMatchSnapshot('journey — own loop added');
      });
    });

    when('[t2] the crew breaks the loop', () => {
      then('the gate passes again', () => {
        expect(scene.cured.output).toContain('src: 0 cycles');
        expect(scene.cured.output).toContain('deps: 1 cycle, not graded');
        // the echoed command text names its own refusal, so read the verdict lines alone
        expect(asVerdictLines(scene.cured).join('\n')).not.toContain('ConstraintError');
        expect(scene.cured.status).toEqual(0);
      });

      then('the verdict matches snapshot', () => {
        expect(asVerdictLines(scene.cured)).toMatchSnapshot('journey — loop broken');
      });
    });
  });
});
