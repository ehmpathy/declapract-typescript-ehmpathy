import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { UnexpectedCodePathError } from 'helpful-errors';
import { genTempDir, given, then, when } from 'test-fns';

import { fix as fixGitignore } from '../git/best-practice/.gitignore.declapract';

/**
 * .what = clamps the shipped `test:lint:cycles` command (#601, #616): it reads `.dpdmrc.yaml`
 *         with node and the `yaml` devDependency, never with `yq`, and fails closed.
 * .why  = `yq` is a host binary that no practice declares, so the lint gate only worked on a box
 *         that happened to have it. the old `// "^$"` fallback was dead syntax on top. node is the
 *         one binary every adopter has, and `yaml` ships as a declared devDependency.
 * .note = the subject is the shipped TEMPLATE, read from __dirname. the exclude expression is
 *         lifted out of the command and run for real in a temp dir, so the test proves what an
 *         adopter's shell computes, not merely the text of the command.
 * .teeth = put the `yq` form back in best-practice/package.json and case1 goes red; drop the
 *          `&&` and case3 goes red (a malformed `.dpdmrc.yaml` no longer stops the gate); drop the
 *          `[ -f .dpdm/grade.cycles.cjs ]` guard and case4 goes red (a raw MODULE_NOT_FOUND).
 */
const repoRoot = join(__dirname, '../../..');
const shipped = JSON.parse(
  readFileSync(join(__dirname, 'best-practice/package.json'), 'utf8'),
);
const command: string = shipped.scripts['test:lint:cycles'];

/**
 * .what = the shell assignment that computes the dpdm exclude regex, lifted from the command
 * .why  = case3 runs this assignment alone, so it proves what an adopter's shell computes
 */
const asExcludeAssignment = (input: { command: string }): string => {
  const match = input.command.match(/(?:^| && )(EXCL=\$\(.+?\)) && /);
  if (!match?.[1])
    throw new UnexpectedCodePathError(
      'shipped test:lint:cycles lacks its EXCL=$(...) && step',
      {
        command: input.command,
        hint: 'the command must run the EXCL assignment before dpdm; restore it in best-practice/package.json',
      },
    );
  return match[1];
};

/**
 * .what = run the whole shipped command in a dir with a `.dpdmrc.yaml` and no grader
 * .why  = case4 proves a partial apply fails fast with a named fix, before dpdm walks a byte
 */
const runCommandWithoutGrader = (): {
  stderr: string;
  exitCode: number;
  isReportDirMade: boolean;
} => {
  const dir = genTempDir({ slug: 'lint-cycles-no-grader' });
  writeFileSync(join(dir, '.dpdmrc.yaml'), 'exclude: []\n');
  // npm and pnpm run scripts through `sh`, so the guard must work under posix sh, not only bash
  const result = spawnSync('sh', ['-c', command], {
    cwd: dir,
    env: { ...process.env, NODE_PATH: join(repoRoot, 'node_modules') },
    encoding: 'utf8',
  });
  return {
    stderr: result.stderr,
    exitCode: result.status ?? -1,
    isReportDirMade: existsSync(join(dir, '.temp')),
  };
};

/**
 * .what = whether git ignores the cycle report path, under the `.gitignore` the git practice writes
 * .why  = case5 ties the report path to the git practice: an adopter never commits the report
 */
const isReportIgnoredByGitPractice = async (): Promise<boolean> => {
  const dir = genTempDir({ slug: 'lint-cycles-report-ignore' });
  execFileSync('git', ['init', '--quiet'], { cwd: dir });
  // .note = the git practice's fix reads only `contents`; the empty context is never touched
  const output = await fixGitignore(
    null,
    {} as Parameters<typeof fixGitignore>[1],
  );
  writeFileSync(join(dir, '.gitignore'), output.contents ?? '');
  const result = spawnSync(
    'git',
    ['check-ignore', '--quiet', '.temp/dpdm.cycles.json'],
    { cwd: dir },
  );
  return result.status === 0;
};

/**
 * .what = run the exclude assignment in a dir that holds the given `.dpdmrc.yaml`
 */
const runExcludeAssignment = (input: {
  dpdmrc: string;
}): { stdout: string; exitCode: number } => {
  const dir = genTempDir({ slug: 'lint-cycles-exclude' });
  writeFileSync(join(dir, '.dpdmrc.yaml'), input.dpdmrc);
  try {
    const stdout = execFileSync(
      'bash',
      ['-c', `${asExcludeAssignment({ command })} && printf '%s' "$EXCL"`],
      {
        cwd: dir,
        env: { ...process.env, NODE_PATH: join(repoRoot, 'node_modules') },
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    ).toString();
    return { stdout, exitCode: 0 };
  } catch (error) {
    // allowlist only the child-process exit; jest's vm realm defeats an `instanceof Error` test
    if (typeof error !== 'object' || error === null || !('status' in error))
      throw error;
    return { stdout: '', exitCode: Number(error.status) };
  }
};

describe('lint test:lint:cycles reads .dpdmrc.yaml via node + yaml (#601, #616)', () => {
  given('[case1] the shipped command', () => {
    when('[t0] its text is read', () => {
      then('it holds no yq', () => {
        expect(command).not.toContain('yq');
      });

      then('it holds no dead // "^$" fallback', () => {
        expect(command).not.toContain('// \\"^$\\"');
        expect(command).not.toContain('"^$"');
      });

      then('it requires yaml through node', () => {
        expect(command).toContain("require('yaml')");
      });

      then('dpdm writes a json report and never sets the exit code itself', () => {
        expect(command).toContain('--output .temp/dpdm.cycles.json');
        expect(command).not.toContain('--exit-code');
      });

      then('a stale report is removed before dpdm runs', () => {
        // both must be present, else an absent part (-1) would pass the order check
        const rmAt = command.indexOf('rm -f .temp/dpdm.cycles.json');
        const dpdmAt = command.indexOf('dpdm --');
        expect(rmAt).toBeGreaterThan(-1);
        expect(dpdmAt).toBeGreaterThan(-1);
        expect(rmAt).toBeLessThan(dpdmAt);
      });

      then('the exclude regex is computed before dpdm reads it', () => {
        // both must be present, else an absent part (-1) would pass the order check
        const exclAt = command.indexOf(asExcludeAssignment({ command }));
        const dpdmAt = command.indexOf('dpdm --');
        expect(exclAt).toBeGreaterThan(-1);
        expect(dpdmAt).toBeGreaterThan(-1);
        expect(exclAt).toBeLessThan(dpdmAt);
        expect(command.slice(dpdmAt)).toContain('"$EXCL"');
      });

      then('the grader reads the report and decides the exit code', () => {
        expect(command).toMatch(
          / && node \.dpdm\/grade\.cycles\.cjs --report \.temp\/dpdm\.cycles\.json$/,
        );
      });

      then('the command matches snapshot', () => {
        expect(command).toMatchSnapshot('test:lint:cycles');
      });
    });
  });

  given('[case2] the shipped devDependencies', () => {
    then('yaml is declared, so the require resolves in every adopter', () => {
      expect(shipped.devDependencies.yaml).toMatch(/^\d+\.\d+\.\d+$/);
    });
  });

  given('[case3] the exclude expression, run in a real shell', () => {
    when('[t0] .dpdmrc.yaml has the shipped empty exclude', () => {
      then('it emits an empty regex and exits 0', () => {
        expect(runExcludeAssignment({ dpdmrc: 'exclude: []\n' })).toEqual({
          stdout: '',
          exitCode: 0,
        });
      });
    });

    when('[t1] .dpdmrc.yaml has no exclude key', () => {
      then('it emits an empty regex and exits 0', () => {
        expect(runExcludeAssignment({ dpdmrc: '# no keys\n' })).toEqual({
          stdout: '',
          exitCode: 0,
        });
      });
    });

    when('[t2] .dpdmrc.yaml holds two adopter entries', () => {
      then('it joins them with |', () => {
        expect(
          runExcludeAssignment({ dpdmrc: 'exclude:\n  - jest\n  - ^foo\n' }),
        ).toEqual({ stdout: 'jest|^foo', exitCode: 0 });
      });
    });

    when('[t3] .dpdmrc.yaml is malformed', () => {
      then('it exits non-zero, so the gate fails closed', () => {
        const result = runExcludeAssignment({ dpdmrc: 'exclude: [\n' });
        expect(result.exitCode).not.toEqual(0);
      });
    });
  });

  given('[case4] a partial apply: the command is new, the grader file is absent', () => {
    when('[t0] the shipped command runs', () => {
      const result = runCommandWithoutGrader();

      then('it exits 2, a constraint the caller fixes', () => {
        expect(result.exitCode).toEqual(2);
      });

      then('it names the absent file and the fix', () => {
        expect(result.stderr).toContain(
          '✋ ConstraintError: .dpdm/grade.cycles.cjs is absent',
        );
        expect(result.stderr).toContain('fix: run `npx declapract apply`');
        expect(result.stderr).not.toContain('MODULE_NOT_FOUND');
      });

      then('it stops before dpdm walks, so no report dir is made', () => {
        expect(result.isReportDirMade).toEqual(false);
      });

      then('the refusal matches snapshot', () => {
        expect(result.stderr).toMatchSnapshot('stderr');
      });
    });
  });

  given('[case5] the report path and the git practice', () => {
    when('[t0] git reads the .gitignore the git practice writes', () => {
      then('the cycle report is ignored, so an adopter never commits it', async () => {
        expect(await isReportIgnoredByGitPractice()).toEqual(true);
      });
    });
  });

  given('[case6] the shipped grader beside the lint gate peers, biome and depcheck', () => {
    const grader = readFileSync(
      join(__dirname, 'best-practice/.dpdm/grade.cycles.cjs'),
      'utf8',
    );
    // .note = biome.jsonc is not strict json (comments, a comma before a close), so read only its first includes list
    const biomeIncludesBlock =
      readFileSync(join(__dirname, 'best-practice/biome.jsonc'), 'utf8').match(
        /"includes":\s*\[([^\]]*)\]/,
      )?.[1] ?? '';
    const biomeIncludes = Array.from(
      biomeIncludesBlock.matchAll(/"([^"]+)"/g),
      (match) => match[1] ?? '',
    );

    when('[t0] biome reads its shipped includes', () => {
      then('every positive include is a .ts glob, so biome never lints the .cjs grader', () => {
        const positives = biomeIncludes.filter((glob) => !glob.startsWith('!'));
        expect(positives.length).toBeGreaterThan(0);
        positives.forEach((glob) => expect(glob).toMatch(/\.ts$/));
      });
    });

    when('[t1] depcheck reads the grader', () => {
      then('the grader requires only node builtins, so depcheck finds no undeclared dep', () => {
        const requires = Array.from(
          grader.matchAll(/require\('([^']+)'\)/g),
          (match) => match[1],
        );
        expect(requires.length).toBeGreaterThan(0);
        requires.forEach((name) => expect(name).toMatch(/^node:/));
      });
    });
  });
});
