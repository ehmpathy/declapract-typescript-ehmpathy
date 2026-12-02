import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { genTempDir, given, then, useBeforeAll, useThen, when } from 'test-fns';

import { getOneTestCommitsCommand } from './.test/getOneTestCommitsCommand';

/**
 * .what = clamps the squash-body red: a commit github squashes lints green under the shipped config
 * .why = conventional-commits-parser ends the body at the first `#NNN` or `BREAKING CHANGE:` line, so
 *        later lines are graded as footer, capped at error 100 by config-conventional. a squash with a long
 *        bullet after a ref reds every pr whose lint range has it (#860, #861 on the #843 squash)
 * .teeth = delete the footer-max-line-length line from the template and [case1] [t0] [t1] [t1.1] [t4] and every
 *          [case3] [t0] [t2] [t3] and [case4] [t1] redden (config-conventional's error 100 reasserts); from the root, the
 *          self-application clamp reddens
 * .note = runs the real commitlint cli over stdin. this file sits at the practice ROOT, so declapract
 *         never emits it
 */

const REPO_ROOT = join(__dirname, '../../..');
const COMMITLINT_BIN = join(REPO_ROOT, 'node_modules/.bin/commitlint');
const CONFIGS = {
  template: join(__dirname, 'best-practice/commitlint.config.js'),
  root: join(REPO_ROOT, 'commitlint.config.js'),
};

// a fake co-author, so no real identity ships in a fixture
const CO_AUTHOR = 'Co-authored-by: Test Human <human@example.com>';

/**
 * .what = fills a lead with whole ` and more words` phrases, up to a width (within 15 chars under it)
 * .why = a line length reads at the call site, so each case names the cell it lands in; whole phrases keep
 *        the snapshot free of a line cut mid-word, which a reader would take for lost output
 */
const asLongLine = (input: { lead: string; width: number }): string =>
  input.lead + ' and more words'.repeat(Math.floor((input.width - input.lead.length) / 15));

/**
 * .what = stdout with each wall of one char read as its width, as `<148 x>`
 * .why = a wall of `x` swamps a snapshot, and two walls that differ by one char should differ by one digit
 */
const asStdoutWithWallsMasked = (input: { stdout: string }): string =>
  input.stdout.replace(/x{20,}/g, (wall) => `<${wall.length} x>`);

/**
 * .what = a footer bullet of an exact width
 * .why = the 140 boundary cell needs an exact length, which whole words cannot promise
 */
const asExactLine = (input: { width: number }): string => `- ${'x'.repeat(input.width - 2)}`;

// a squash body: issue refs, then a line past the 100-char conventional cap
const SQUASH_BODY = [
  'fix(husky): forbid-timestamps hook refuses every time-of-day variant (#843)',
  '',
  '* fix(husky): forbid-timestamps hook refuses every time-of-day variant',
  '',
  '- hook halts every time-of-day variant',
  '',
  CO_AUTHOR,
  '',
  '* cont(husky): check.timestamps catches masked digits',
  '',
  '- no file kind is skipped',
  '- closes #845',
  '',
  CO_AUTHOR,
  '',
  '* cont(husky): check.timestamps meets main',
  '',
  '- merge main #827, whose hook names file and line only, never the line text',
  asLongLine({ lead: '- a line past the 100-char conventional cap', width: 130 }),
  '',
  CO_AUTHOR,
  '',
  '---------',
  '',
  CO_AUTHOR,
].join('\n');

// the real #843 squash body from main, with its co-author swapped for a fake. its one line past 140 is the
// 143-char bullet that opens `- a clock digit masked by any character halts`, the line `[t1]` sees warn
const SQUASH_BODY_843 = [
  'fix(husky): forbid-timestamps hook refuses every time-of-day variant (#843)',
  '',
  '* fix(husky): forbid-timestamps hook refuses every time-of-day variant',
  '',
  '- hook halts hhmmZ, hh:mmZ, a date then bare hhmm, one-digit h:mm, hour-only meridiem',
  '- a date with no time of day still passes',
  '- reads every file byte-wise, so a non-utf8 byte no longer hides a clock',
  '- one test per variant; upgrade journey via the lock suite',
  '- repo skill check.timestamps.probe runs the real hook over lines or files, with tests',
  '- behavior route, fulcrums, and dreams for followups',
  '',
  CO_AUTHOR,
  '',
  '* cont(husky): check.timestamps catches masked digits, dash time ids, and stamps in code files',
  '',
  '- masked clock: a digit swapped for x halts while the hour keeps one real digit',
  '- dash time id hh-mm-ss-fff halts bare with its zone, or after a date',
  '- no file kind is skipped: .ts and .sh are scanned like every other file',
  '- the lock restamps with the hook; root .husky copy synced',
  '- test fixtures spell clock digits fullwidth, restored at runtime',
  '- closes #845',
  '',
  CO_AUTHOR,
  '',
  '* cont(husky): check.timestamps catches any mask and compact zoned clocks',
  '',
  '- a clock digit masked by any character halts, in every masked shape; F17 holds out hex letters, blanks, joins, phrase-end punctuation, + and =',
  '- a compact zoned clock after a lead T or a dot halts with no left edge; a ticket id with no zone passes',
  '- mask classes built with printf octal escapes, so the hook still parses when pre-commit sources it under posix sh; a sh-sourced case clamps it',
  '- the lock restamps with the hook; root .husky copy synced',
  '',
  CO_AUTHOR,
  '',
  '* cont(husky): check.timestamps meets main, line-only halt and malfunction helper',
  '',
  '- merge main #827, whose hook names file and line only, never the line text',
  '- the hook keeps main\'s malfunction helper and its --no-renames ACMT stage list',
  '- halt assertions and snapshots move to the file and line shape',
  '- fault cases read the malfunction words main chose',
  '- main\'s rename, key, and binary cases renumber to case26 to case28',
  '- their clocks move to fullwidth fixtures, since .ts files are now scanned',
  '- the probe reads the file line, so a scanned line cannot pose as the detail',
  '- lock restamped; the root lock keeps main\'s rework',
  '',
  CO_AUTHOR,
  '',
  '* cont(husky): check.timestamps ends with a newline',
  '',
  '- the merged hook lost its final newline in a copy; restore it in both copies',
  '- lock restamped to the hook as it now stands',
  '',
  CO_AUTHOR,
  '',
  '---------',
  '',
  CO_AUTHOR,
].join('\n');

// an everyday commit: valid header, short body, no ref
const PLAIN_COMMIT = ['fix(lint): grade dpdm cycles', '', '- dpdm runs on every pr'].join('\n');

// an everyday commit whose short bullet cites an issue, so the footer opens with no line past 100
const SHORT_REF_COMMIT = ['fix(lint): cite the dpdm issue', '', '- dpdm runs on every pr', '- closes #827'].join('\n');

// an everyday commit with a body line past 140 and no ref, so the line stays in the body
const LONG_BODY_COMMIT = [
  'fix(lint): grade dpdm cycles',
  '',
  asLongLine({ lead: '- dpdm runs on every pr, a line past the 140-char body allowance', width: 160 }),
].join('\n');

// a note opener, then a line past 100 chars
const BREAKING_BODY = [
  'feat(cli): rename the plan flag',
  '',
  '- the plan flag is now --mode plan',
  'BREAKING CHANGE: the --plan flag is gone',
  asLongLine({ lead: '- callers that pass --plan must move to --mode plan', width: 130 }),
].join('\n');

// the squash body with a header that has no type, so the header rules must red. the parser finds no
// `type(scope): ` prefix, so it reads no type AND no subject: `subject-empty` fires beside a visible subject
const MALFORMED_HEADER_BODY = SQUASH_BODY.replace(/^fix\(husky\): /, 'Fixed the husky hook: ');

/**
 * .what = lints one message via the real commitlint cli, under one config
 * .why = the verdict a human reads in ci is the cli's, so the clamp reads the cli, never a parse of the config
 */
const runCommitlint = (input: {
  config: string;
  message: string;
}): { status: number; stdout: string } => {
  const result = spawnSync(COMMITLINT_BIN, ['--config', input.config, '--verbose'], {
    input: input.message,
    cwd: REPO_ROOT,
    env: { ...process.env, FORCE_COLOR: '0' }, // plain text, so the snapshot reads at a glance
    timeout: 60_000, // a hung cli fails this test, never the whole suite
  });

  // fail fast if the cli never ran, so a red case cannot pass on a null exit
  if (result.error)
    throw new ConstraintError('commitlint did not run', {
      bin: COMMITLINT_BIN,
      config: input.config,
      cause: result.error,
      hint: 'run `pnpm install` so node_modules/.bin/commitlint exists',
    });

  // fail fast if a signal or the timeout killed the cli, since its exit is then null
  if (result.status === null)
    throw new MalfunctionError('commitlint was killed before it exited', {
      config: input.config,
      signal: result.signal,
      hint: 'SIGTERM means the 60s spawn timeout fired; rerun the case alone to see whether the cli hangs',
    });

  // fail fast if the cli linted naught (a config it could not load), and show its stderr
  const stdout = result.stdout.toString();
  if (!stdout)
    throw new MalfunctionError('commitlint printed no stdout', {
      config: input.config,
      status: result.status,
      stderr: result.stderr.toString(),
      hint: 'the cli linted naught; a config it could not load is the usual cause, so read stderr',
    });

  return { status: result.status, stdout };
};

// git, with no identity, signature, or hook from the host
const GIT_ISOLATED = [
  '-c',
  'user.name=Test Human',
  '-c',
  'user.email=human@example.com',
  '-c',
  'commit.gpgsign=false',
  '-c',
  'tag.gpgsign=false',
  '-c',
  'core.hooksPath=/dev/null',
];

/**
 * .what = the host env with every `GIT_*` var dropped
 * .why = a suite launched from a git hook inherits `GIT_DIR` or `GIT_INDEX_FILE`, which would point the
 *        temp repo's git at this repo's history; the range clamp must read only the temp repo
 */
const asEnvSansGitVars = (input: { env: NodeJS.ProcessEnv }): NodeJS.ProcessEnv =>
  Object.fromEntries(Object.entries(input.env).filter(([key]) => !key.startsWith('GIT_')));

/**
 * .what = runs one git command in a repo, and fails fast on a non-zero exit
 * .why = the range clamp builds a real history; a setup step that fails must never pass as a lint verdict
 */
const runGit = (input: { repo: string; args: string[]; stdin: string | null }): void => {
  const result = spawnSync('git', [...GIT_ISOLATED, ...input.args], {
    cwd: input.repo,
    env: asEnvSansGitVars({ env: process.env }),
    input: input.stdin ?? undefined,
    timeout: 60_000,
  });
  if (result.status !== 0)
    throw new MalfunctionError('git setup step failed', {
      args: input.args,
      status: result.status,
      signal: result.signal,
      cause: result.error,
      hint: 'a setup step failed, so the history under test was never built; read the cause, then stderr, for why',
      stderr: result.stderr?.toString(),
    });
};

/**
 * .what = one empty commit per message, in order, each message kept verbatim
 * .why = the range clamps grade commit messages only, so no file content is owed
 */
const setCommits = (input: { repo: string; messages: string[] }): void =>
  input.messages.forEach((message) =>
    runGit({ repo: input.repo, args: ['commit', '--allow-empty', '--cleanup=verbatim', '-F', '-'], stdin: message }),
  );

/**
 * .what = a temp repo whose `origin/main` and pull branch are laid out per the input
 * .why = `test:commits` grades from the merge base with `origin/main` to HEAD, so each clamp lays
 *        out exactly where its commits sit: below the base, on the pull, or merged in after
 * .note = base = 'tracked' points `origin/main` at the main line; 'absent' leaves it unset;
 *         'unrelated' points it at an orphan commit that shares no ancestor with the pull
 */
const genRepoWithPull = (input: {
  slug: string;
  config: string;
  main: string[];
  pull: string[];
  mainAfterFork: string[];
  base: 'tracked' | 'absent' | 'unrelated';
}): { repo: string } => {
  // fail fast on a contradiction, since a merged-in main needs a tracked origin/main to merge from
  if (input.mainAfterFork.length > 0 && input.base !== 'tracked')
    throw new ConstraintError('mainAfterFork needs base: tracked', {
      base: input.base,
      hint: "set base to 'tracked', or pass mainAfterFork: []",
    });

  const repo = genTempDir({ slug: input.slug, git: true });

  // the config, and the deps its extends names
  fs.copyFileSync(input.config, join(repo, 'commitlint.config.js'));
  fs.symlinkSync(join(REPO_ROOT, 'node_modules'), join(repo, 'node_modules'));

  // the main line: a seed, then its commits, tracked as origin/main where asked
  runGit({ repo, args: ['checkout', '-q', '-b', 'mainline'], stdin: null });
  runGit({ repo, args: ['commit', '--allow-empty', '-m', 'chore(init): seed the repo'], stdin: null });
  setCommits({ repo, messages: input.main });
  if (input.base === 'tracked') runGit({ repo, args: ['update-ref', 'refs/remotes/origin/main', 'HEAD'], stdin: null });

  // the pull: cut from the main line, then its own commits
  runGit({ repo, args: ['checkout', '-q', '-b', 'pull'], stdin: null });
  setCommits({ repo, messages: input.pull });

  // main moves on after the fork, then the pull merges it in, as an author who catches up
  if (input.mainAfterFork.length > 0) {
    runGit({ repo, args: ['checkout', '-q', 'mainline'], stdin: null });
    setCommits({ repo, messages: input.mainAfterFork });
    runGit({ repo, args: ['update-ref', 'refs/remotes/origin/main', 'HEAD'], stdin: null });
    runGit({ repo, args: ['checkout', '-q', 'pull'], stdin: null });
    runGit({ repo, args: ['merge', '-m', "Merge branch 'main' into pull", 'refs/remotes/origin/main'], stdin: null }); // a fixed message, since git's default text varies by version
  }

  // an origin/main with no shared ancestor, for the unrelated-history clamp
  if (input.base === 'unrelated') {
    runGit({ repo, args: ['checkout', '-q', '--orphan', 'elsewhere'], stdin: null });
    runGit({ repo, args: ['commit', '--allow-empty', '-m', 'chore(init): an unrelated root'], stdin: null });
    runGit({ repo, args: ['update-ref', 'refs/remotes/origin/main', 'HEAD'], stdin: null });
    runGit({ repo, args: ['checkout', '-q', 'pull'], stdin: null });
  }

  return { repo };
};

/**
 * .what = masks the shas in the range line `test:commits` prints
 * .why = each run commits anew, so its shas differ; the snapshot must read the same every run
 */
const asStdoutWithShasMasked = (input: { stdout: string }): string =>
  input.stdout.replace(/ from [0-9a-f]{7,} \(/g, ' from <sha> (').replace(/ to [0-9a-f]{7,} \(HEAD\)/g, ' to <sha> (HEAD)');

/**
 * .what = runs a `test:commits` command in a repo, as `npm run` would, with this repo's bins on PATH
 * .why = the wish names `test:commits` itself, so the clamp must read the range it reads, not only stdin
 */
const runTestCommits = (input: {
  repo: string;
  command: string;
}): { status: number; stdout: string; stderr: string } => {
  const result = spawnSync('sh', ['-c', input.command], { // `npm run` uses sh (dash on ubuntu ci), so a bashism reds here too
    cwd: input.repo,
    env: {
      ...asEnvSansGitVars({ env: process.env }),
      PATH: `${join(REPO_ROOT, 'node_modules/.bin')}:${process.env.PATH}`,
      FORCE_COLOR: '0',
    },
    timeout: 60_000,
  });
  if (result.error || result.status === null)
    throw new MalfunctionError('test:commits did not run to an exit', {
      command: input.command,
      signal: result.signal,
      cause: result.error,
      hint: 'a signal means the 60s spawn timeout fired; rerun the case alone to see whether a git or commitlint step hangs',
    });
  // fail fast if a run printed no verdict: a graded run owes stdout, and only an exit 2 may print its named error on stderr alone
  const stdout = result.stdout.toString();
  const stderr = result.stderr.toString();
  const hasVerdict = result.status === 2 ? Boolean(stdout || stderr) : Boolean(stdout);
  if (!hasVerdict)
    throw new MalfunctionError('test:commits printed no verdict', {
      command: input.command,
      status: result.status,
      stderr,
      hint: 'a run that grades must print on stdout; only an exit 2 may print a ConstraintError on stderr alone',
    });
  return { status: result.status, stdout, stderr };
};

describe('conventional-commits commitlint on a github squash body', () => {
  // the template alone: the self-application clamp makes the root equal it, byte for byte
  given('[case1] the template commitlint.config.js', () => {
    const config = CONFIGS.template;

    when('[t0] a squash body cites issues and has a line past 100 chars', () => {
      then('commitlint exits 0 with no ✖; only the footer blank-line rule warns', () => {
        const result = runCommitlint({ config, message: SQUASH_BODY });
        expect(result.stdout).not.toContain('✖');
        expect(result.stdout).toContain('[footer-leading-blank]');
        expect(result.stdout).not.toContain('[footer-max-line-length]');
        expect(result.status).toEqual(0);
        expect(result.stdout).toMatchSnapshot();
      });
    });

    when('[t1] the real #843 squash body is linted', () => {
      then('commitlint exits 0; the 143-char line only warns', () => {
        const result = runCommitlint({ config, message: SQUASH_BODY_843 });
        expect(result.stdout).not.toContain('✖');
        expect(result.stdout).toContain('[footer-max-line-length]');
        expect(result.status).toEqual(0);
        expect(result.stdout).toMatchSnapshot();
      });
    });

    when('[t1.1] a footer line sits exactly at the 140 cap, or one past it', () => {
      then('140 is quiet; 141 warns on the footer rule; neither reds', () => {
        const atCap = runCommitlint({
          config,
          message: ['fix(husky): halt more clocks', '', '- closes #845', asExactLine({ width: 140 })].join('\n'),
        });
        const pastCap = runCommitlint({
          config,
          message: ['fix(husky): halt more clocks', '', '- closes #845', asExactLine({ width: 141 })].join('\n'),
        });
        expect(atCap.stdout).not.toContain('[footer-max-line-length]');
        expect(pastCap.stdout).toContain("footer's lines must not be longer than 140 characters [footer-max-line-length]");
        expect([atCap.status, pastCap.status]).toEqual([0, 0]);
        expect({ atCap: asStdoutWithWallsMasked({ stdout: atCap.stdout }), pastCap: asStdoutWithWallsMasked({ stdout: pastCap.stdout }) }).toMatchSnapshot(); // the walls read as their widths, so the two differ by one visible digit
      });
    });

    when('[t2] the header is malformed', () => {
      then('commitlint still exits non-zero, and names a header rule', () => {
        expect(MALFORMED_HEADER_BODY.startsWith('Fixed the husky hook: ')).toEqual(true); // the swap took
        const result = runCommitlint({ config, message: MALFORMED_HEADER_BODY });
        expect(result.stdout).toContain('✖');
        expect(result.stdout).toMatch(/\[(type-empty|subject-empty)\]/);
        expect(result.status).not.toEqual(0);
        expect(result.stdout).toMatchSnapshot();
      });
    });

    when('[t3] a plain commit has a short body and no ref', () => {
      then('commitlint exits 0 with 0 problems, 0 warnings', () => {
        const result = runCommitlint({ config, message: PLAIN_COMMIT });
        expect(result.stdout).toContain('found 0 problems, 0 warnings');
        expect(result.status).toEqual(0);
        expect(result.stdout).toMatchSnapshot();
      });
    });

    when('[t3.1] a short bullet cites an issue, every line ≤100', () => {
      then('commitlint exits 0; only the footer blank-line rule warns', () => {
        const result = runCommitlint({ config, message: SHORT_REF_COMMIT });
        expect(result.stdout).not.toContain('✖');
        expect(result.stdout).not.toContain('[footer-max-line-length]');
        expect(result.stdout).toContain('[footer-leading-blank]'); // the ref bullet follows a non-blank line
        expect(result.status).toEqual(0);
        expect(result.stdout).toMatchSnapshot();
      });
    });

    when('[t3.2] a body line runs past 140 and no line cites an issue', () => {
      then('commitlint exits 0; a ⚠ names the body line', () => {
        const result = runCommitlint({ config, message: LONG_BODY_COMMIT });
        expect(result.stdout).not.toContain('✖');
        expect(result.stdout).toContain('[body-max-line-length]');
        expect(result.status).toEqual(0);
        expect(result.stdout).toMatchSnapshot();
      });
    });

    when('[t4] a BREAKING CHANGE line opens the footer, then a line past 100 chars', () => {
      then('commitlint exits 0 with no ✖; only the footer blank-line rule warns', () => {
        const result = runCommitlint({ config, message: BREAKING_BODY });
        expect(result.stdout).not.toContain('✖');
        expect(result.stdout).toContain('[footer-leading-blank]');
        expect(result.status).toEqual(0);
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  given('[case2] a config that lacks the footer override, as the root had before the sync (config-conventional 19.x: footer error 100)', () => {
    // config-conventional plus the body allowance alone: the body side grades at warn 140, the footer at error 100
    const scene = useBeforeAll(async () => {
      const dir = genTempDir({ slug: 'commitlint-sans-footer' });
      const config = join(dir, 'commitlint.config.js');
      fs.writeFileSync(
        config,
        `module.exports = { extends: [${JSON.stringify(
          require.resolve('@commitlint/config-conventional', { paths: [REPO_ROOT] }),
        )}], rules: { 'body-max-line-length': [1, 'always', 140] } };\n`,
      );
      return { config };
    });

    // the exact line the #860 and #861 logs show
    const FOOTER_RED_860 = "✖   footer's lines must not be longer than 100 characters [footer-max-line-length]";

    const LONG_LINE = asLongLine({ lead: '- a line past the 100-char conventional cap', width: 130 });

    when('[t0] the long line sits after the first issue ref', () => {
      then('precondition: the installed config-conventional grades the footer at error 100', () => {
        // config-conventional is esm, so read its rule in a child node, as commitlint loads it
        const entry = require.resolve('@commitlint/config-conventional', { paths: [REPO_ROOT] });
        const result = spawnSync(
          'node',
          [
            '--input-type=module',
            '-e',
            `import c from ${JSON.stringify(pathToFileURL(entry).href)}; console.log(JSON.stringify(c.rules['footer-max-line-length']));`,
          ],
          { timeout: 60_000 },
        );
        expect({ status: result.status, stderr: result.stderr.toString() }).toEqual({ status: 0, stderr: '' }); // a dead child reds with its cause, not a json parse
        expect(JSON.parse(result.stdout.toString())).toEqual([2, 'always', 100]);
      });

      then('commitlint reds on footer-max-line-length — the cause of #860 and #861', () => {
        const message = ['fix(husky): halt more clocks', '', '- closes #845', LONG_LINE].join('\n');
        const result = runCommitlint({ config: scene.config, message });
        expect(result.stdout).toContain(FOOTER_RED_860);
        expect(result.status).not.toEqual(0);
        expect(result.stdout).toMatchSnapshot();
      });
    });

    when('[t1] the same long line sits before the first issue ref', () => {
      then('commitlint exits 0 — before the ref the line is body, under the 140 body cap', () => {
        const message = ['fix(husky): halt more clocks', '', LONG_LINE, '- closes #845'].join('\n');
        const result = runCommitlint({ config: scene.config, message });
        expect(result.stdout).not.toContain('✖');
        expect(result.status).toEqual(0);
        expect(result.stdout).toMatchSnapshot();
      });
    });

    when('[t2] a BREAKING CHANGE line opens the footer, then a line past 100 chars', () => {
      then('commitlint reds on footer-max-line-length — the note opener counts too', () => {
        const result = runCommitlint({ config: scene.config, message: BREAKING_BODY });
        expect(result.stdout).toContain(FOOTER_RED_860);
        expect(result.status).not.toEqual(0);
        expect(result.stdout).toMatchSnapshot();
      });
    });
  });

  // each `test:commits` command as shipped, run under the template config, so the root cannot drift unseen
  const SHIPPED = {
    template: {
      command: getOneTestCommitsCommand({ packageJson: join(__dirname, 'best-practice/package.json') }),
      config: CONFIGS.template,
    },
    root: {
      command: getOneTestCommitsCommand({ packageJson: join(REPO_ROOT, 'package.json') }),
      config: CONFIGS.template,
    },
  };

  // both run, though the self-application clamp pins them equal: the root command is the one ci executes, and a
  // string-equality test does not prove that it runs as written against real git history
  Object.entries(SHIPPED).forEach(([name, shipped]) => {
    given(`[case3] the ${name} test:commits command, under the template config, over a pull cut from origin/main`, () => {
      when('[t0] the squash of #843 is the pull\'s one commit', () => {
        const scene = useBeforeAll(async () =>
          genRepoWithPull({
            slug: `test-commits-${name}`,
            config: shipped.config,
            main: [],
            pull: [SQUASH_BODY_843],
            mainAfterFork: [],
            base: 'tracked',
          }),
        );

        then('test:commits exits 0 with no ✖; the 143-char footer line only warns', () => {
          const result = runTestCommits({ repo: scene.repo, command: shipped.command });
          expect(result.stdout).toContain('test:commits: 1 commit, from ');
          expect(result.stdout).toContain('fix(husky): forbid-timestamps hook refuses every time-of-day variant (#843)');
          expect(result.stdout).not.toContain('✖');
          expect(result.stdout).toContain("footer's lines must not be longer than 140 characters [footer-max-line-length]");
          expect(result.status).toEqual(0);
          expect(asStdoutWithShasMasked({ stdout: result.stdout })).toMatchSnapshot();
        });
      });

      when('[t1] the pull\'s one commit has a malformed header', () => {
        const scene = useBeforeAll(async () =>
          genRepoWithPull({
            slug: `test-commits-${name}-malformed`,
            config: shipped.config,
            main: [],
            pull: [MALFORMED_HEADER_BODY],
            mainAfterFork: [],
            base: 'tracked',
          }),
        );

        then('test:commits exits non-zero, and names a header rule', () => {
          const result = runTestCommits({ repo: scene.repo, command: shipped.command });
          expect(result.stdout).toMatch(/\[(type-empty|subject-empty)\]/);
          expect(result.status).not.toEqual(0);
          expect(asStdoutWithShasMasked({ stdout: result.stdout })).toMatchSnapshot();
        });
      });

      when('[t2] the squash is one of several commits on the pull, not the last', () => {
        const scene = useBeforeAll(async () =>
          genRepoWithPull({
            slug: `test-commits-${name}-several`,
            config: shipped.config,
            main: [],
            pull: [PLAIN_COMMIT, SQUASH_BODY_843, SHORT_REF_COMMIT],
            mainAfterFork: [],
            base: 'tracked',
          }),
        );

        then('test:commits lints all three, newest first, and exits 0 with no ✖; the squash only warns', () => {
          // commitlint walks the range newest first, so the snap reads short-ref, the squash, then plain
          const result = runTestCommits({ repo: scene.repo, command: shipped.command });
          expect(result.stdout).toContain('test:commits: 3 commits, from ');
          expect(result.stdout.indexOf('cite the dpdm issue')).toBeLessThan(result.stdout.indexOf('(#843)'));
          expect(result.stdout).toContain('(#843)');
          expect(result.stdout.match(/⧗ {3}input:/g)?.length).toEqual(3);
          expect(result.stdout).not.toContain('✖');
          expect(result.status).toEqual(0);
          expect(asStdoutWithShasMasked({ stdout: result.stdout })).toMatchSnapshot();
        });
      });

      when('[t3] the pull is a release commit on top of the squash', () => {
        const scene = useBeforeAll(async () =>
          genRepoWithPull({
            slug: `test-commits-${name}-release`,
            config: shipped.config,
            main: [],
            pull: [SQUASH_BODY_843, 'chore(release): v0.2.0 🎉'],
            mainAfterFork: [],
            base: 'tracked',
          }),
        );

        then('test:commits lints both, and exits 0; the squash only warns', () => {
          const result = runTestCommits({ repo: scene.repo, command: shipped.command });
          expect(result.stdout).toContain('(#843)');
          expect(result.stdout).toContain('chore(release): v0.2.0');
          expect(result.stdout).not.toContain('✖');
          expect(result.status).toEqual(0);
          expect(asStdoutWithShasMasked({ stdout: result.stdout })).toMatchSnapshot();
        });
      });
    });

    /**
     * .what = clamps the range of #878: test:commits grades only the commits a pull adds
     * .why = under the last-tag range, a malformed squash on main reddened every later pull (#860, #861)
     */
    given(`[case4] the ${name} test:commits command, over the range a pull adds (#878)`, () => {
      when('[t0] main has a malformed commit below the pull\'s fork point', () => {
        const scene = useBeforeAll(async () =>
          genRepoWithPull({
            slug: `test-commits-${name}-below-base`,
            config: shipped.config,
            main: [MALFORMED_HEADER_BODY],
            pull: [PLAIN_COMMIT],
            mainAfterFork: [],
            base: 'tracked',
          }),
        );

        then('it grades only the pull\'s commit, never main\'s, and exits 0', () => {
          const result = runTestCommits({ repo: scene.repo, command: shipped.command });
          expect(result.stdout).toContain('test:commits: 1 commit, from ');
          expect(result.stdout.match(/⧗ {3}input:/g)?.length).toEqual(1);
          expect(result.stdout).not.toContain('Fixed the husky hook');
          expect(result.stdout).not.toContain('✖');
          expect(result.status).toEqual(0);
          expect(asStdoutWithShasMasked({ stdout: result.stdout })).toMatchSnapshot();
        });
      });

      when('[t1] the pull\'s own commit has a footer line past 140, below a ref', () => {
        const scene = useBeforeAll(async () =>
          genRepoWithPull({
            slug: `test-commits-${name}-own-footer`,
            config: shipped.config,
            main: [MALFORMED_HEADER_BODY],
            pull: [
              ['fix(commits): grade the pull range', '', '- closes #878', asExactLine({ width: 150 })].join('\n'),
            ],
            mainAfterFork: [],
            base: 'tracked',
          }),
        );

        then('the footer warn shows, so the pull\'s commit is graded; it exits 0 per the warn-140 config', () => {
          const result = runTestCommits({ repo: scene.repo, command: shipped.command });
          expect(result.stdout).toContain('test:commits: 1 commit, from ');
          expect(result.stdout).toContain("footer's lines must not be longer than 140 characters [footer-max-line-length]");
          expect(result.stdout).not.toContain('Fixed the husky hook');
          expect(result.status).toEqual(0);
          expect(asStdoutWithWallsMasked({ stdout: asStdoutWithShasMasked({ stdout: result.stdout }) })).toMatchSnapshot();
        });
      });

      when('[t2] main gains a malformed commit after the fork, and the pull merges main in', () => {
        const scene = useBeforeAll(async () =>
          genRepoWithPull({
            slug: `test-commits-${name}-merged-in`,
            config: shipped.config,
            main: [],
            pull: [PLAIN_COMMIT],
            mainAfterFork: [MALFORMED_HEADER_BODY],
            base: 'tracked',
          }),
        );

        const result = useThen('test:commits runs on the pull', async () =>
          runTestCommits({ repo: scene.repo, command: shipped.command }),
        );

        then('the range line counts, as a number, each commit commitlint then shows: the pull\'s and the merge', () => {
          // a count git refuses must never print as a range line, so assert the digits and git's silence on stderr
          const count = result.stdout.match(/^test:commits: (\d+) commits?, from [0-9a-f]{7,} \(merge base with origin\/main\) to [0-9a-f]{7,} \(HEAD\)$/m)?.[1];
          expect(count).toEqual('2');
          expect(result.stdout.match(/⧗ {3}input:/g)?.length).toEqual(2);
          expect(result.stderr).not.toMatch(/fatal|usage:/);
        });

        then('main\'s commit stays out, the merge is graded clean, and it exits 0', () => {
          expect(result.stdout).not.toContain('Fixed the husky hook');
          expect(result.stdout).not.toContain('✖');
          expect(result.status).toEqual(0);
          // the two blank lines after the merge input are commitlint's own render of a commit with no body, kept verbatim
          expect(asStdoutWithShasMasked({ stdout: result.stdout })).toMatchSnapshot();
        });
      });

      when('[t3] the pull is stacked on a parent pull whose commit is malformed (F05)', () => {
        const scene = useBeforeAll(async () =>
          genRepoWithPull({
            slug: `test-commits-${name}-stacked`,
            config: shipped.config,
            main: [],
            pull: [MALFORMED_HEADER_BODY, PLAIN_COMMIT], // the parent's commit, then the child's
            mainAfterFork: [],
            base: 'tracked',
          }),
        );

        then('it grades the parent\'s commit, exits non-zero, and names the rule', () => {
          const result = runTestCommits({ repo: scene.repo, command: shipped.command });
          expect(result.stdout).toContain('test:commits: 2 commits, from ');
          expect(result.stdout).toMatch(/\[(type-empty|subject-empty)\]/);
          expect(result.status).not.toEqual(0);
          expect(asStdoutWithShasMasked({ stdout: result.stdout })).toMatchSnapshot();
        });
      });

      when('[t4] HEAD is the origin/main tip, as on a deploy run', () => {
        const scene = useBeforeAll(async () =>
          genRepoWithPull({
            slug: `test-commits-${name}-on-base`,
            config: shipped.config,
            main: [MALFORMED_HEADER_BODY],
            pull: [],
            mainAfterFork: [],
            base: 'tracked',
          }),
        );

        then('it prints a 0-commit range line, grades naught, and exits 0', () => {
          const result = runTestCommits({ repo: scene.repo, command: shipped.command });
          expect(result.stdout).toContain('test:commits: 0 commits, from ');
          const ends = result.stdout.match(/ from ([0-9a-f]{7,}) \(merge base with origin\/main\) to ([0-9a-f]{7,}) \(HEAD\)/);
          expect(ends?.[1]).toBeDefined();
          expect(ends?.[1]).toEqual(ends?.[2]); // the two ends are one commit, so the reader sees why naught was graded
          expect(result.stdout).not.toContain('⧗');
          expect(result.status).toEqual(0);
          expect(asStdoutWithShasMasked({ stdout: result.stdout })).toMatchSnapshot();
        });
      });

      when('[t5] the repo has no origin/main', () => {
        const scene = useBeforeAll(async () =>
          genRepoWithPull({
            slug: `test-commits-${name}-absent`,
            config: shipped.config,
            main: [],
            pull: [PLAIN_COMMIT],
            mainAfterFork: [],
            base: 'absent',
          }),
        );

        then('it exits 2 before commitlint runs, with a named error that names the fix', () => {
          const result = runTestCommits({ repo: scene.repo, command: shipped.command });
          expect(result.status).toEqual(2);
          expect(result.stdout).not.toContain('⧗');
          expect(result.stderr).toContain('✋ ConstraintError: test:commits found no merge base with origin/main');
          expect(result.stderr).toContain('fetch it: git fetch origin main');
          expect(result.stderr.startsWith('✋ ConstraintError:')).toEqual(true); // the named error stands in place of git's own text
          expect(result.stderr).not.toContain('fatal:');
          expect(result.stderr).toMatchSnapshot();
        });
      });

      when('[t6] origin/main shares no ancestor with the pull', () => {
        const scene = useBeforeAll(async () =>
          genRepoWithPull({
            slug: `test-commits-${name}-unrelated`,
            config: shipped.config,
            main: [MALFORMED_HEADER_BODY],
            pull: [PLAIN_COMMIT],
            mainAfterFork: [],
            base: 'unrelated',
          }),
        );

        then('it exits 2 with the named error, and never grades all of history', () => {
          const result = runTestCommits({ repo: scene.repo, command: shipped.command });
          expect(result.status).toEqual(2);
          expect(result.stdout).not.toContain('⧗'); // an empty base that reached commitlint would grade every commit
          expect(result.stderr).toContain('✋ ConstraintError: test:commits found no merge base with origin/main');
          expect(result.stderr).toMatchSnapshot();
        });
      });

      when('[t7] main has the squash of #843 below the fork, and the pull is a release commit, as #860', () => {
        const scene = useBeforeAll(async () =>
          genRepoWithPull({
            slug: `test-commits-${name}-860`,
            config: shipped.config,
            main: [SQUASH_BODY_843],
            pull: ['chore(release): v0.51.2 🎉'],
            mainAfterFork: [],
            base: 'tracked',
          }),
        );

        then('it grades the release commit alone: no #843 input, no footer warn, and it exits 0', () => {
          const result = runTestCommits({ repo: scene.repo, command: shipped.command });
          expect(result.stdout).toContain('test:commits: 1 commit, from ');
          expect(result.stdout).toContain('chore(release): v0.51.2');
          expect(result.stdout.match(/⧗ {3}input:/g)?.length).toEqual(1);
          expect(result.stdout).not.toContain('(#843)');
          expect(result.stdout).not.toContain('[footer-max-line-length]');
          expect(result.status).toEqual(0);
          expect(asStdoutWithShasMasked({ stdout: result.stdout })).toMatchSnapshot();
        });
      });

      when('[t8] the daily pull: three clean commits, and main has a malformed one below the fork', () => {
        const scene = useBeforeAll(async () =>
          genRepoWithPull({
            slug: `test-commits-${name}-daily`,
            config: shipped.config,
            main: [MALFORMED_HEADER_BODY],
            pull: [PLAIN_COMMIT, 'feat(cli): rename the plan flag', 'chore(deps): bump yaml'],
            mainAfterFork: [],
            base: 'tracked',
          }),
        );

        then('it grades all three, each clean, with no warn and no red, and it exits 0', () => {
          const result = runTestCommits({ repo: scene.repo, command: shipped.command });
          expect(result.stdout).toContain('test:commits: 3 commits, from ');
          expect(result.stdout.match(/⧗ {3}input:/g)?.length).toEqual(3);
          expect(result.stdout.match(/✔ {3}found 0 problems, 0 warnings/g)?.length).toEqual(3);
          expect(result.stdout).not.toContain('✖');
          expect(result.stdout).not.toContain('⚠');
          expect(result.stdout).not.toContain('Fixed the husky hook');
          expect(result.status).toEqual(0);
          expect(asStdoutWithShasMasked({ stdout: result.stdout })).toMatchSnapshot();
        });
      });
    });
  });
});
