import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

import { executeApply } from 'declapract';
import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

// executeApply is slow (full practice evaluation), so widen the jest budget
jest.setTimeout(180_000);

/**
 * .what = clamps the shipped `test:lint:practs` gate (#924): ci fails while a declapract review
 *         marker stands in a tracked file, and passes once each one is cleared.
 * .why  = a fix that cannot decide for the adopter stamps a review marker; with no gate, the
 *         marker ships to main unseen. the gate rides inside `test:lint`, which ci runs.
 * .note = the subject is the shipped template, read from __dirname, and run for real via `sh -c`
 *         (the shell npm uses) in a temp git repo. so the test proves what an adopter's ci does.
 * .teeth = drop the `[:]` and case2.t0 goes red (the gate matches its own package.json line);
 *          drop the exit 2 branch and case2.t1 goes red; drop the chain entry and case6 goes red.
 */

/**
 * .what = the commands a package.json on disk declares, as a lookup of command by key
 * .why  = both the shipped template and an applied adopter file are read here; a file with no
 *         `scripts` object must fail at the read, by name, never as a vague TypeError in a case
 */
const getAllPackageCommands = (input: { path: string }): Record<string, string> => {
  const parsed: unknown = (() => {
    try {
      return JSON.parse(readFileSync(input.path, 'utf8'));
    } catch (error) {
      // a native ENOENT or SyntaxError names no remedy; wrap it with the path and a hint
      throw new MalfunctionError('the package.json could not be read as json', {
        path: input.path,
        cause: error instanceof Error ? error.message : String(error),
        hint: 'check that the file exists and parses as json',
      });
    }
  })();
  const commands: unknown =
    typeof parsed === 'object' && parsed !== null && 'scripts' in parsed
      ? parsed.scripts
      : null;
  if (typeof commands !== 'object' || commands === null)
    throw new MalfunctionError('the package.json lacks a scripts object', {
      path: input.path,
      hint: 'check the file the apply wrote, or the shipped template, for a `scripts` key',
    });
  return Object.fromEntries(
    Object.entries(commands).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
};

/**
 * .what = one command from a lookup, by key
 * .why  = an absent key must fail by name, never as `expect(undefined)` deep in a case
 */
const getOneCommand = (input: {
  commands: Record<string, string>;
  key: string;
  path: string;
}): string => {
  const value = input.commands[input.key];
  if (value === undefined)
    throw new MalfunctionError('the package.json lacks a command', {
      key: input.key,
      path: input.path,
      hint: 'declare the command under `scripts` in the shipped lint best-practice package.json',
    });
  return value;
};

const SHIPPED_PATH = join(__dirname, 'best-practice/package.json');
const shippedCommands = getAllPackageCommands({ path: SHIPPED_PATH });
const command = getOneCommand({
  commands: shippedCommands,
  key: 'test:lint:practs',
  path: SHIPPED_PATH,
});
const chain = getOneCommand({
  commands: shippedCommands,
  key: 'test:lint',
  path: SHIPPED_PATH,
});

/**
 * .what = the marker word a declapract fix stamps, built from parts so this file never carries it
 */
const MARKER = ['@declapract', 'review'].join(':');

/**
 * .what = the npm that ships beside the node binary this test runs on
 * .why  = a bare `npm` resolves through the host PATH, where a shell function or a second install
 *         may answer (rule.forbid.bare-host-deps); this pins the one npm the test's node came with
 */
const NODE_BIN_DIR = dirname(process.execPath);
const NPM_BIN = join(NODE_BIN_DIR, 'npm');
if (!existsSync(NPM_BIN))
  throw new ConstraintError('no npm beside the node binary that runs this test', {
    npmBin: NPM_BIN,
    hint: 'run the suite on a node install that bundles npm (nvm, the official tarball, or setup-node)',
  });

/**
 * .what = run a command via sh in a dir; capture stdout, stderr, and the exit code
 * .why  = the gate's contract is its exit code and its two streams, so each case asserts all three
 * .note = GIT_CEILING_DIRECTORIES stops git from a climb out of the temp dir into a parent repo;
 *         NODE_BIN_DIR leads PATH, so a chained `npm run` inside a command reaches NPM_BIN too
 */
const runShell = (input: {
  dir: string;
  file: string;
  args: string[];
}): { stdout: string; stderr: string; exitCode: number } => {
  const env = {
    ...process.env,
    PATH: [NODE_BIN_DIR, process.env.PATH ?? ''].filter(Boolean).join(':'),
    GIT_CEILING_DIRECTORIES: dirname(realpathSync(input.dir)),
    // pin the locale, so git and npm speak the same words on every host the snapshots meet
    LC_ALL: 'C',
    LANG: 'C',
  };
  // spawnSync returns both streams on every exit, so a pass's stderr is measured, never assumed
  const run = spawnSync(input.file, input.args, {
    cwd: realpathSync(input.dir),
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  // a spawn failure (absent binary, bad cwd) is no exit code at all
  if (run.error)
    throw new MalfunctionError('the child process could not start', {
      file: input.file,
      args: input.args,
      cause: run.error.message,
      hint: 'check that the binary exists and the dir is readable',
    });

  // a signal kill carries `status: null`; it must never read as exit 0
  if (run.status === null)
    throw new MalfunctionError('the child process ended by a signal, not an exit code', {
      file: input.file,
      args: input.args,
      signal: run.signal,
      hint: 'a jest timeout, an oom kill, or an outside kill ends a child this way; rerun alone to see which',
    });

  return {
    stdout: run.stdout.toString(),
    stderr: run.stderr.toString(),
    exitCode: run.status,
  };
};

/**
 * .what = mask the volatile parts of a run's output: the temp repo path, the home dir, and clock stamps
 * .why  = a snapshot must pin the shape a human reads, never the path or time of one run
 * .note = pure: the caller resolves the repo path; the home dir is read once, at module load
 */
const HOME_DIR = homedir();
const asMaskedOutput = (input: {
  repo: string;
  result: { stdout: string; stderr: string; exitCode: number };
}): { stdout: string; stderr: string; exitCode: number } => {
  const mask = (text: string): string =>
    text
      .split(input.repo)
      .join('[repo]')
      .split(HOME_DIR)
      .join('[home]')
      .replace(/\d{4}-\d{2}-\d{2}T[\d:._-]+Z?/g, '[time]')
      // a stub step of the case6 chain is a fixture; a real step echoes its own tool line
      .replace(/^> (true|false)$/gm, '> [stub step]');
  return {
    stdout: mask(input.result.stdout),
    stderr: mask(input.result.stderr),
    exitCode: input.result.exitCode,
  };
};

/**
 * .what = write files into a dir, each path relative to it
 * .why  = markers land in nested paths (config/, src/), so parent dirs must exist first
 */
const setFiles = (input: {
  dir: string;
  files: Record<string, string>;
}): void => {
  Object.entries(input.files).forEach(([path, content]) => {
    mkdirSync(dirname(join(input.dir, path)), { recursive: true });
    writeFileSync(join(input.dir, path), content);
  });
};

/**
 * .what = stage every file in a temp git repo, so git grep reads them as tracked
 * .why  = a silent stage failure would leave files untracked and the gate green for the wrong reason
 */
const setStaged = (input: { dir: string }): void => {
  const staged = runShell({ dir: input.dir, file: 'git', args: ['add', '-A'] });
  if (staged.exitCode !== 0)
    throw new MalfunctionError('git add failed in the gate test repo', {
      dir: input.dir,
      stderr: staged.stderr,
      hint: 'check that git is installed and the temp dir under /tmp/test-fns is writable',
    });
};

/**
 * .what = a temp git repo whose package.json carries the shipped gate, with the given files tracked
 * .why  = the gate reads tracked files only, so each case needs a real index to grep
 */
const genGateRepo = (input: {
  slug: string;
  tracked: Record<string, string>;
}): string => {
  const dir = genTempDir({ slug: input.slug, git: true });
  setFiles({
    dir,
    files: {
      'package.json': JSON.stringify(
        { name: 'gate-demo', scripts: { 'test:lint:practs': command } },
        null,
        2,
      ),
      ...input.tracked,
    },
  });
  setStaged({ dir });
  return dir;
};

/**
 * .what = run the shipped gate in a dir, as npm would
 * .why  = npm runs a package command via `sh -c`, so this proves the bytes an adopter's ci runs
 */
const runGate = (input: { dir: string }): ReturnType<typeof runShell> =>
  runShell({ dir: input.dir, file: 'sh', args: ['-c', command] });

describe('lint test:lint:practs fails ci on a declapract review marker (#924)', () => {
  given('[case1] the shipped command', () => {
    when('[t0] its text is read', () => {
      then('it greps tracked files for the marker word via the [:] form', () => {
        expect(command).toContain(
          "git grep --no-color -I -nE '@declapract[:]review' -- . ':(exclude,glob)**/CHANGELOG.md'",
        );
      });

      then('it never carries the marker word itself', () => {
        expect(command).not.toContain(MARKER);
      });

      then('test:lint runs it last in the chain', () => {
        expect(chain).toMatch(/ && npm run test:lint:practs$/);
      });

      then('the commands match snapshot', () => {
        expect({ 'test:lint:practs': command, 'test:lint': chain }).toMatchSnapshot();
      });
    });
  });

  given('[case2] a repo whose tracked files carry no marker', () => {
    const dir = genGateRepo({
      slug: 'lint-practs-gate',
      tracked: { 'src/index.ts': 'export const x = 1;\n' },
    });

    when('[t0] the gate runs, and its own package.json line is tracked', () => {
      then('it exits 0 and prints naught', () => {
        const result = runGate({ dir });
        expect(result).toEqual({ stdout: '', stderr: '', exitCode: 0 });
        expect(asMaskedOutput({ repo: realpathSync(dir), result })).toMatchSnapshot();
      });
    });

    when('[t1] a fix stamps a marker into a tracked file', () => {
      then('it exits 2, lists the file:line, and names the fix', () => {
        setFiles({
          dir,
          files: {
            'serverless.yml': `service: demo\n# ${MARKER} — could not auto-insert ACCESS\n`,
          },
        });
        setStaged({ dir });
        const result = runGate({ dir });
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toContain(`serverless.yml:2:# ${MARKER}`);
        expect(result.stderr).toContain('✋ ConstraintError:');
        expect(result.stderr).not.toContain('MalfunctionError');
        expect(asMaskedOutput({ repo: realpathSync(dir), result })).toMatchSnapshot();
      });
    });

    when('[t2] the marker is cleared', () => {
      then('it exits 0 again', () => {
        // re-stage, so serverless.yml is tracked here whether or not [t1] ran first
        setFiles({
          dir,
          files: { 'serverless.yml': 'service: demo\n' },
        });
        setStaged({ dir });
        const result = runGate({ dir });
        expect(result).toEqual({ stdout: '', stderr: '', exitCode: 0 });
        expect(asMaskedOutput({ repo: realpathSync(dir), result })).toMatchSnapshot();
      });
    });
  });

  given('[case3] a repo with markers in two tracked files', () => {
    const dir = genGateRepo({
      slug: 'lint-practs-gate-backlog',
      tracked: {
        'config/prep.json': `{\n  "${MARKER}": "copy each value to the derived name"\n}\n`,
        'src/getEnvironment.ts': `// ${MARKER}: pick by hand\nexport const x = 1;\n`,
      },
    });

    when('[t0] the gate runs', () => {
      then('it exits 2 and lists every line', () => {
        const result = runGate({ dir });
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toContain('config/prep.json:2:');
        expect(result.stdout).toContain('src/getEnvironment.ts:1:');
        expect(asMaskedOutput({ repo: realpathSync(dir), result })).toMatchSnapshot();
      });
    });

    when('[t1] the gate runs with both streams merged, as a ci log shows them', () => {
      then('the ConstraintError line lands after the listed lines it points above to', () => {
        // `exec 2>&1` merges the streams for every command in the line, not just the last
        const result = runShell({ dir, file: 'sh', args: ['-c', `exec 2>&1; ${command}`] });
        expect(result.exitCode).toEqual(2);
        const lines = result.stdout.trimEnd().split('\n');
        expect(lines.slice(0, -1).every((line) => line.includes(MARKER))).toBe(true);
        expect(lines.at(-1)).toMatch(/^✋ ConstraintError: /);
        expect(asMaskedOutput({ repo: realpathSync(dir), result })).toMatchSnapshot();
      });
    });
  });

  given('[case4] a marker in an untracked file only', () => {
    const dir = genGateRepo({ slug: 'lint-practs-gate-untracked', tracked: {} });
    setFiles({ dir, files: { 'scratch.md': `${MARKER} in local scratch\n` } });

    when('[t0] the gate runs', () => {
      then('it exits 0, since ci never has the file', () => {
        const result = runGate({ dir });
        expect(result).toEqual({ stdout: '', stderr: '', exitCode: 0 });
        expect(asMaskedOutput({ repo: realpathSync(dir), result })).toMatchSnapshot();
      });
    });
  });

  given('[case5] a dir that is no git checkout', () => {
    const dir = genTempDir({ slug: 'lint-practs-gate-nogit' });

    when('[t0] the gate runs', () => {
      then('it exits 1 as a malfunction, never as a marker', () => {
        const result = runGate({ dir });
        expect(result.exitCode).toEqual(1);
        expect(result.stderr).toContain('fatal: not a git repository');
        expect(result.stderr).toContain(
          '💥 MalfunctionError: git grep failed with exit 128. read the git error above, then fix what it names.',
        );
        expect(result.stderr).not.toContain('ConstraintError');
        expect(asMaskedOutput({ repo: realpathSync(dir), result })).toMatchSnapshot();
      });
    });
  });

  given('[case5b] a tracked doc that quotes the marker word, a misfire (cell c11)', () => {
    const dir = genGateRepo({
      slug: 'lint-practs-gate-misfire',
      tracked: {
        '.behavior/v1.demo/0.wish.md': `the stamp a fix leaves reads ${MARKER}, and ci must catch it\n`,
      },
    });

    when('[t0] the gate runs', () => {
      then('it exits 2, names the doc, and says why a marker fails ci', () => {
        const result = runGate({ dir });
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toContain('.behavior/v1.demo/0.wish.md:1:');
        expect(result.stderr).toContain('each one is an open ask that would ship unanswered');
        expect(result.stderr).not.toContain('reword');
        expect(asMaskedOutput({ repo: realpathSync(dir), result })).toMatchSnapshot();
      });
    });

    when('[t1] the author rewords the doc', () => {
      then('it exits 0, since the doc no longer carries the marker word', () => {
        setFiles({
          dir,
          files: {
            '.behavior/v1.demo/0.wish.md': 'the stamp a fix leaves is a declapract review marker, and ci must catch it\n',
          },
        });
        setStaged({ dir });
        const result = runGate({ dir });
        expect(result).toEqual({ stdout: '', stderr: '', exitCode: 0 });
        expect(asMaskedOutput({ repo: realpathSync(dir), result })).toMatchSnapshot();
      });
    });
  });

  given('[case5c] a generated CHANGELOG.md that quotes the marker word', () => {
    const dir = genGateRepo({
      slug: 'lint-practs-gate-changelog',
      tracked: {
        'CHANGELOG.md': `* **lint:** clear ${MARKER} markers after the upgrade\n`,
        'packages/app/CHANGELOG.md': `* **lint:** clear ${MARKER} markers after the upgrade\n`,
      },
    });

    when('[t0] the gate runs', () => {
      then('it exits 0, since a release tool writes those files and no human can reword them', () => {
        const result = runGate({ dir });
        expect(result).toEqual({ stdout: '', stderr: '', exitCode: 0 });
        expect(asMaskedOutput({ repo: realpathSync(dir), result })).toMatchSnapshot();
      });
    });
  });

  given('[case5e] a tracked binary file whose bytes carry the marker word', () => {
    const dir = genGateRepo({
      slug: 'lint-practs-gate-binary',
      tracked: { 'assets/blob.bin': `\u0000\u0001${MARKER}\u0000` },
    });

    when('[t0] the gate runs', () => {
      then('it exits 0, since a binary carries no line an author can act on', () => {
        const result = runGate({ dir });
        expect(result).toEqual({ stdout: '', stderr: '', exitCode: 0 });
        expect(asMaskedOutput({ repo: realpathSync(dir), result })).toMatchSnapshot();
      });
    });
  });

  given('[case5d] the gate runs from a package dir inside a larger repo', () => {
    const dir = genGateRepo({
      slug: 'lint-practs-gate-subdir',
      tracked: {
        'packages/app/src/a.ts': `// ${MARKER}: pick by hand\n`,
        'packages/other/src/b.ts': `// ${MARKER}: pick by hand\n`,
      },
    });

    when('[t0] the gate runs with packages/app as its cwd, as npm does there', () => {
      then('it lists only the marker under that package', () => {
        // cd from the repo root, so git still finds the repo while the cwd is the package
        const result = runShell({
          dir,
          file: 'sh',
          args: ['-c', `cd packages/app && ${command}`],
        });
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toEqual(`src/a.ts:1:// ${MARKER}: pick by hand\n`);
        expect(result.stderr).toContain('✋ ConstraintError:');
        expect(asMaskedOutput({ repo: realpathSync(dir), result })).toMatchSnapshot();
      });
    });
  });

  given('[case6] the chain, as ci runs it: npm run test:lint', () => {
    /**
     * .what = a temp git repo whose package.json wires the shipped `test:lint` chain
     * .why  = case6 proves the chain carries the gate's exit up; the earlier steps are stubbed
     *         to `true` or `false`, so only the gate and the `&&` order are under test
     */
    const genChainRepo = (input: {
      slug: string;
      earlier: string;
      tracked: Record<string, string>;
    }): string => {
      const dir = genGateRepo({ slug: input.slug, tracked: input.tracked });
      setFiles({
        dir,
        files: {
          'package.json': JSON.stringify(
            {
              name: 'gate-demo',
              scripts: {
                'test:lint:biome': input.earlier,
                'test:lint:cycles': 'true',
                'test:lint:deps': 'true',
                'test:lint:practs': command,
                'test:lint': chain,
              },
            },
            null,
            2,
          ),
        },
      });
      setStaged({ dir });
      return dir;
    };

    when('[t0] the earlier steps pass and a marker stands', () => {
      then('npm run test:lint exits 2, with the ConstraintError', () => {
        const dir = genChainRepo({
          slug: 'lint-practs-chain',
          earlier: 'true',
          tracked: { 'src/a.ts': `// ${MARKER}: pick by hand\n` },
        });
        const result = runShell({ dir, file: NPM_BIN, args: ['run', 'test:lint'] });
        expect(result.exitCode).toEqual(2);
        expect(result.stderr).toContain('✋ ConstraintError:');
        expect(asMaskedOutput({ repo: realpathSync(dir), result })).toMatchSnapshot();
      });
    });

    when('[t1] the earlier steps pass and no marker stands', () => {
      then('npm run test:lint exits 0', () => {
        const dir = genChainRepo({
          slug: 'lint-practs-chain-clean',
          earlier: 'true',
          tracked: { 'src/a.ts': 'export const a = 1;\n' },
        });
        const result = runShell({ dir, file: NPM_BIN, args: ['run', 'test:lint'] });
        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toContain('> test:lint:practs');
        expect(result.stderr).toEqual('');
        expect(asMaskedOutput({ repo: realpathSync(dir), result })).toMatchSnapshot();
      });
    });

    when('[t2] an earlier step fails and a marker stands', () => {
      then('the job is red on the earlier step; the gate never runs this round', () => {
        const dir = genChainRepo({
          slug: 'lint-practs-chain-earlier',
          earlier: 'false',
          tracked: { 'src/a.ts': `// ${MARKER}: pick by hand\n` },
        });
        const result = runShell({ dir, file: NPM_BIN, args: ['run', 'test:lint'] });
        // `false` exits 1, and npm carries that 1 up; the chain stops before the gate
        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toContain('> test:lint:biome');
        expect(result.stdout).not.toContain('> test:lint:practs');
        expect(result.stderr).not.toContain('ConstraintError');
        expect(asMaskedOutput({ repo: realpathSync(dir), result })).toMatchSnapshot();
      });
    });
  });

  given('[case8] the chain from a stamp to a red ci, link by link', () => {
    /**
     * .what = every `@declapract:<word>` that a non-test source file under src/ spells
     * .why  = a stamper that spells another word would ship stamps the gate cannot see
     */
    const getAllDeclapractColonWords = (): string[] => {
      const srcDir = join(__dirname, '../..');
      const pattern = new RegExp(['@declapract', '([a-z]+)'].join(':'), 'g');
      return readdirSync(srcDir, { recursive: true })
        .filter((path): path is string => typeof path === 'string')
        .filter((path) => path.endsWith('.ts') && !path.includes('.test.'))
        .flatMap((path) =>
          Array.from(
            readFileSync(join(srcDir, path), 'utf8').matchAll(pattern),
            (match) => match[1] ?? '',
          ),
        );
    };

    when('[t0] the stampers under src/ are read', () => {
      then('each one spells the marker word the gate greps for, and no other', () => {
        const words = getAllDeclapractColonWords();
        expect(words.length).toBeGreaterThan(0);
        expect([...new Set(words)]).toEqual(['review']);
      });
    });

    when('[t1] the shipped tests-any test command is read', () => {
      then('it runs test:lint, so the gate reaches every ci that runs npm test', () => {
        const path = join(__dirname, '../tests-any/best-practice/package.json');
        const testCommand = getOneCommand({
          commands: getAllPackageCommands({ path }),
          key: 'test',
          path,
        });
        expect(testCommand.split(' && ')).toContain('npm run test:lint');
      });
    });
  });

  given('[case7] declapract apply installs the gate into an adopter package.json', () => {
    /**
     * .what = seed package.json scripts in a clone of a bare lint-node repo, apply it, read back
     * .why  = only a real executeApply proves the CONTAINS fix lands the gate in an adopter repo;
     *         the whole file before and after is returned, so each case snaps what the fix rewrote
     */
    const applyPackageJson = async (input: {
      slug: string;
      scripts: Record<string, string> | null;
    }): Promise<{
      dir: string;
      before: string | null;
      after: string;
      commands: Record<string, string>;
    }> => {
      const dir = genTempDir({
        slug: input.slug,
        clone: './src/practices/lint/.test/assets/repo-dpdmrc-extant',
        symlink: [{ at: 'declarations', to: './src/.test/assets/lint/declarations' }],
      });
      if (input.scripts)
        setFiles({
          dir,
          files: {
            'package.json': JSON.stringify(
              { name: 'test-project', version: '1.0.0', scripts: input.scripts },
              null,
              2,
            ),
          },
        });
      const path = join(dir, 'package.json');
      const before = existsSync(path) ? readFileSync(path, 'utf8') : null;
      await executeApply({
        config: join(dir, 'declapract.use.yml'),
        file: 'package.json',
      });
      return {
        dir,
        before,
        after: readFileSync(path, 'utf8'),
        commands: getAllPackageCommands({ path }),
      };
    };

    // one apply serves [t0] and [t2]: both seed the prior declared chain, and the apply is the slow step
    const appliedDeclared = useBeforeAll(
      async () =>
        applyPackageJson({
          slug: 'lint-practs-apply-declared',
          scripts: {
            'test:lint':
              'npm run test:lint:biome && npm run test:lint:cycles && npm run test:lint:deps',
          },
        }),
      170_000,
    );

    when('[t0] the adopter carries the prior declared chain (cell c13)', () => {
      const applied = appliedDeclared;

      then('test:lint:practs is written and test:lint runs it last', () => {
        expect(applied.commands['test:lint:practs']).toEqual(command);
        expect(applied.commands['test:lint']).toEqual(chain);
      });

      then('the whole package.json before and after the apply is pinned', () => {
        expect({ before: applied.before, after: applied.after }).toMatchSnapshot();
      });
    });

    when('[t1] the adopter carries no test:lint key (cell c14)', () => {
      const applied = useBeforeAll(
        async () =>
          applyPackageJson({ slug: 'lint-practs-apply-absent', scripts: null }),
        170_000,
      );

      then('the whole declared chain is written, the gate included', () => {
        expect(applied.commands['test:lint:practs']).toEqual(command);
        expect(applied.commands['test:lint']).toEqual(chain);
      });

      then('the whole package.json before and after the apply is pinned', () => {
        expect({ before: applied.before, after: applied.after }).toMatchSnapshot();
      });
    });

    when('[t2] the adopter carries markers, then the apply lands the gate (vision case 4)', () => {
      const applied = useBeforeAll(async () => {
        // the gate reads a git index, so the applied dir becomes a checkout once, here
        const init = runShell({
          dir: appliedDeclared.dir,
          file: 'git',
          args: ['init', '-q'],
        });
        if (init.exitCode !== 0)
          throw new MalfunctionError('git init failed in the applied repo', {
            dir: appliedDeclared.dir,
            stderr: init.stderr,
            hint: 'check that git is installed and the temp dir under /tmp/test-fns is writable',
          });
        return appliedDeclared;
      });

      then('the command the apply wrote surfaces the whole backlog at once, exit 2', () => {
        // run the applied copy, not the template, so a defect in the json rewrite shows here
        setFiles({
          dir: applied.dir,
          files: {
            'src/getEnvironment.ts': `// ${MARKER}: pick an access by hand\n`,
            'config/prep.json': `{ "${MARKER}": "copy each value to the derived name" }\n`,
          },
        });
        setStaged({ dir: applied.dir });
        const result = runShell({
          dir: applied.dir,
          file: 'sh',
          args: [
            '-c',
            getOneCommand({
              commands: applied.commands,
              key: 'test:lint:practs',
              path: join(applied.dir, 'package.json'),
            }),
          ],
        });
        expect(result.exitCode).toEqual(2);
        expect(result.stdout).toEqual(
          [
            `config/prep.json:1:{ "${MARKER}": "copy each value to the derived name" }`,
            `src/getEnvironment.ts:1:// ${MARKER}: pick an access by hand`,
            '',
          ].join('\n'),
        );
        expect(result.stderr).toContain('✋ ConstraintError:');
        expect(
          asMaskedOutput({ repo: realpathSync(applied.dir), result }),
        ).toMatchSnapshot();
      });

      then('once both markers are cleared, the applied command exits 0', () => {
        setFiles({
          dir: applied.dir,
          files: {
            'src/getEnvironment.ts': "export const access = 'prep';\n",
            'config/prep.json': '{}\n',
          },
        });
        setStaged({ dir: applied.dir });
        const result = runShell({
          dir: applied.dir,
          file: 'sh',
          args: [
            '-c',
            getOneCommand({
              commands: applied.commands,
              key: 'test:lint:practs',
              path: join(applied.dir, 'package.json'),
            }),
          ],
        });
        expect(result).toEqual({ stdout: '', stderr: '', exitCode: 0 });
        expect(
          asMaskedOutput({ repo: realpathSync(applied.dir), result }),
        ).toMatchSnapshot();
      });
    });
  });
});
