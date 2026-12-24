import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { MalfunctionError } from 'helpful-errors';
import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

import { getAllKeyrackKeyNamesForEnv } from './best-practice/src/infra/useKeyrack.prep';

/**
 * .what = proves the own-key gate of the shipped `useKeyrack` template against REAL rhachet
 *         keyrack: a role key absent never refuses, an own key absent refuses, named, exit 2, and
 *         `is-optional-if-has` still waives a keyed strict source.
 * .why  = the unit suite proves the CALLS against a stub; whether a keyed strict call truly refuses,
 *         and truly honors the waiver, is rhachet's code. this runs it.
 * .invariant = enforces `define.invariant.test-suites-demand-only-own-keys`, and pins the
 *         assumptions it leans on (the waiver per key; one refusal per run).
 * .teeth = restore one bulk strict source over the merged manifest and [case1] reddens (exit 2 on
 *          the role key); drop the keyed strict loop and [case2] reddens (exit 0 on an absent own key).
 * .note = INTEGRATION: each case writes a temp git repo, then a child node process (cwd = that repo,
 *         `CI` unset, since `useKeyrack` skips in ci) loads the template via esbuild-register and
 *         calls `useKeyrack({ env: 'test', owner, mode: 'strict' })`. the child is owed: keyrack's
 *         refusal ends the process with `process.exit(2)`.
 * .note = the owner `declapract-probe` has no host manifest on any machine, so no real key is read
 *         or touched, and each probe key reads `absent` alike on a laptop and a ci runner.
 * .note = it sits at the practice root, so declapract never reads it as a declaration.
 * .note = known defect, pinned on purpose: each refusal snap ends in rhachet's
 *         `hint: use mode: 'lenient' if partial results are acceptable`. for an own key that advice
 *         is wrong: lenient drops the gate on a key the tests read. the line is rhachet's render,
 *         not this template's; it stays verbatim so rhachet's fix shows here as a snap diff.
 *         likewise rhachet's own: the locked footer `ask a human to set the keys` beside an `unlock`
 *         tip (case15), and the waiver-absent tip that names no waiver key (case3).
 * .note = rhachet writes each refusal block to both stdout and stderr, so each refusal case pins
 *         stderr equal to stdout, then snaps stdout once.
 */

const TEMPLATE = join(__dirname, 'best-practice/src/infra/useKeyrack.prep.ts');
const ESBUILD_REGISTER = require.resolve('esbuild-register');
const OWNER = 'declapract-probe';

// the role manifest a repo extends from another package; it lists a key no test of the repo reads
const ROLE_MANIFEST = {
  path: '.agent/repo=probepkg/role=agent/keyrack.yml',
  text: 'org: ehmpathy\nenv.test:\n  - DECLAPRACT_PROBE_ROLE_KEY',
};

// the most a child boot may take; keyrack's cli is local, so a run past this is a hang, not a slow host
const CHILD_TIMEOUT_MS = 60000;

/**
 * .what = write the given files into a fresh temp git repo, and return its root.
 * .why  = each case runs in its own repo, so one case's manifest never leaks into another's boot.
 */
const genTempRepoWithFiles = (input: { slug: string; files: Record<string, string> }): string => {
  const root = genTempDir({ slug: input.slug, git: true });
  Object.entries(input.files).forEach(([path, text]) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  });
  return root;
};

/**
 * .what = cast an access to the node `-e` source that loads the template and runs its strict boot.
 * .why  = the child runs this text; each value is json-quoted, so a path never breaks the source.
 */
const asUseKeyrackStrictBootCommand = (input: { access: 'test' | 'prep' | 'prod'; echoKeys: string[] }): string =>
  [
    `require(${JSON.stringify(TEMPLATE)}).useKeyrack({ env: ${JSON.stringify(input.access)}, owner: ${JSON.stringify(OWNER)}, mode: 'strict' });`,
    ...Array.from(
      input.echoKeys,
      (key) => `console.log(${JSON.stringify(`${key}=`)} + (process.env[${JSON.stringify(key)}] ?? '<unset>'));`,
    ),
  ].join(' ');

/**
 * .what = run the template's strict boot in a temp repo with the given files, and return the child's
 *         exit status and stdout.
 * .why  = keyrack's strict refusal ends its process with `process.exit(2)`, so the boot must run in
 *         a child: only there can the test read the real exit code beside the block a human reads.
 */
const runUseKeyrackStrict = (input: {
  slug: string;
  files: Record<string, string>;
  env: Record<string, string>;
  access: 'test' | 'prep' | 'prod';
  echoKeys?: string[];
}): { status: number | null; stdout: string; stderr: string } => {
  // write the repo
  const root = genTempRepoWithFiles({ slug: input.slug, files: input.files });

  // run the template's strict boot in it, in a child the refusal may end
  const command = asUseKeyrackStrictBootCommand({ access: input.access, echoKeys: input.echoKeys ?? [] });
  const result = spawnSync(process.execPath, ['-r', ESBUILD_REGISTER, '-e', command], {
    cwd: root,
    env: { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '', ...input.env },
    encoding: 'utf8',
    timeout: CHILD_TIMEOUT_MS,
  });

  // a child that never ran, or ran past the bound, is a harness fault, not a verdict
  if (result.error)
    throw new MalfunctionError('the useKeyrack child boot did not complete', {
      slug: input.slug,
      cause: result.error,
      hint: `a timeout past ${CHILD_TIMEOUT_MS}ms means a hung keyrack cli; else check that node and esbuild-register load`,
    });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
};

/**
 * .what = write a temp HOME whose os.direct vault for the probe owner has each given slug, and
 *         return its path.
 * .why  = keyrack reads a not-granted key as `locked` when its vault has the slug; a temp HOME
 *         makes that status real and hermetic, with no host keyrack read or touched.
 */
const genTempHomeWithLockedSlugs = (input: { slug: string; slugs: string[] }): string => {
  const home = genTempDir({ slug: input.slug });
  const path = join(home, '.rhachet/keyrack/vault/os.direct', `owner=${OWNER}`, 'keyrack.direct.json');
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(Object.fromEntries(input.slugs.map((slug) => [slug, { value: 'probe' }]))));
  return home;
};

/**
 * .what = run one bulk strict `keyrack.source` (no `key`) in a temp repo with the given files: the
 *         boot as it stood before the own-key gate.
 * .why  = rhachet's own read of a manifest, through its public sdk, is the baseline the gate must
 *         match; its refusal block names every key it reads as strictly required.
 */
const runKeyrackBulkStrict = (input: {
  slug: string;
  files: Record<string, string>;
}): { status: number | null; stdout: string; stderr: string } => {
  const root = genTempRepoWithFiles({ slug: input.slug, files: input.files });
  const command = `require(${JSON.stringify(require.resolve('rhachet/keyrack'))}).keyrack.source({ env: 'test', owner: ${JSON.stringify(OWNER)}, mode: 'strict' })`;
  const result = spawnSync(process.execPath, ['-e', command], {
    cwd: root,
    env: { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '' },
    encoding: 'utf8',
    timeout: CHILD_TIMEOUT_MS,
  });
  if (result.error)
    throw new MalfunctionError('the bulk keyrack child did not complete', {
      slug: input.slug,
      cause: result.error,
      hint: `a timeout past ${CHILD_TIMEOUT_MS}ms means a hung keyrack cli`,
    });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
};

// the key names a keyrack refusal block lists, as `<org>.<env>.<KEY>` lines
const getAllKeyNamesFromRefusal = (input: { text: string }): string[] =>
  [...input.text.matchAll(/ehmpathy\.(?:all|test)\.([A-Z0-9_]+)/g)].map((match) => match[1]!);

// the ansi color codes keyrack paints a tty with, so a snapshot reads the same on any terminal
const asTextWithoutAnsi = (input: { text: string }): string =>
  input.text.replace(/\u001b\[[0-9;]*m/g, '');

describe('useKeyrack own-key gate, against real rhachet keyrack', () => {
  given('[case1][#855][#850] a role key absent, the own key waived by its is-optional-if-has (the incident)', () => {
    when('[t0] the strict boot runs', () => {
      const run = useBeforeAll(async () =>
        runUseKeyrackStrict({
          slug: 'use-keyrack-role-key-absent',
          files: {
            '.agent/keyrack.yml': [
              'org: ehmpathy',
              'extends:',
              `  - ${ROLE_MANIFEST.path}`,
              'env.all:',
              '  - key: DECLAPRACT_PROBE_PROFILE',
              '    is-optional-if-has: DECLAPRACT_PROBE_ACCESS_KEY',
              'env.test: null',
            ].join('\n'),
            [ROLE_MANIFEST.path]: ROLE_MANIFEST.text,
          },
          env: { DECLAPRACT_PROBE_ACCESS_KEY: 'probe-access-key' },
          access: 'test',
        }),
      );

      then('the boot proceeds: exit 0, no refusal for the role key, none for the waived own key', () => {
        expect(run.stdout).not.toContain('strictly required');
        expect(run.status).toEqual(0);
      });

      then('the boot prints naught: the suite boots clean', () => {
        expect(run.stdout).toEqual('');
        expect(run.stderr).toEqual('');
      });
    });
  });

  given('[case2] an own key absent, beside the same absent role key', () => {
    when('[t0] the strict boot runs', () => {
      const run = useBeforeAll(async () =>
        runUseKeyrackStrict({
          slug: 'use-keyrack-own-key-absent',
          files: {
            '.agent/keyrack.yml': [
              'org: ehmpathy',
              'extends:',
              `  - ${ROLE_MANIFEST.path}`,
              'env.test:',
              '  - DECLAPRACT_PROBE_OWN_KEY',
            ].join('\n'),
            [ROLE_MANIFEST.path]: ROLE_MANIFEST.text,
          },
          env: {},
          access: 'test',
        }),
      );

      then('the boot refuses with exit 2', () => {
        expect(run.status).toEqual(2);
      });

      then('the refusal names the own key, and never the role key', () => {
        expect(run.stdout).toContain('ehmpathy.test.DECLAPRACT_PROBE_OWN_KEY');
        expect(run.stdout).toContain('strictly required');
        expect(run.stdout).not.toContain('DECLAPRACT_PROBE_ROLE_KEY');
      });

      then('the refusal a human reads matches snapshot', () => {
        expect(run.stdout).toContain('some keys were not granted, yet are strictly required');
        expect(run.stderr).toEqual(run.stdout);
        expect(asTextWithoutAnsi({ text: run.stdout })).toMatchSnapshot('own key absent refusal');
      });
    });
  });

  given('[case3] the own key with is-optional-if-has, its waiver key absent', () => {
    when('[t0] the strict boot runs', () => {
      const run = useBeforeAll(async () =>
        runUseKeyrackStrict({
          slug: 'use-keyrack-own-key-unwaived',
          files: {
            '.agent/keyrack.yml': [
              'org: ehmpathy',
              'env.all:',
              '  - key: DECLAPRACT_PROBE_PROFILE',
              '    is-optional-if-has: DECLAPRACT_PROBE_ACCESS_KEY',
              'env.test: null',
            ].join('\n'),
          },
          env: {},
          access: 'test',
        }),
      );

      then('the waiver does not apply, so the boot refuses with exit 2 on the own key', () => {
        expect(run.status).toEqual(2);
        expect(run.stdout).toContain('DECLAPRACT_PROBE_PROFILE');
      });

      then('the refusal a human reads matches snapshot', () => {
        expect(run.stdout).toContain('rhx keyrack set --owner declapract-probe --key DECLAPRACT_PROBE_PROFILE');
        expect(run.stderr).toEqual(run.stdout);
        expect(asTextWithoutAnsi({ text: run.stdout })).toMatchSnapshot('own key unwaived refusal');
      });
    });
  });

  given('[case4] with prep access: a role key absent under env.prep, beside an own key absent', () => {
    when('[t0] the strict boot runs with prep access (a cloud acceptance run)', () => {
      const run = useBeforeAll(async () =>
        runUseKeyrackStrict({
          slug: 'use-keyrack-prep-access',
          files: {
            '.agent/keyrack.yml': [
              'org: ehmpathy',
              'extends:',
              '  - .agent/repo=probepkg/role=agent/keyrack.yml',
              'env.prep:',
              '  - DECLAPRACT_PROBE_OWN_KEY',
            ].join('\n'),
            '.agent/repo=probepkg/role=agent/keyrack.yml':
              'org: ehmpathy\nenv.prep:\n  - DECLAPRACT_PROBE_ROLE_KEY',
          },
          env: {},
          access: 'prep',
        }),
      );

      then('the boot refuses with exit 2 on the own key, named for prep, and never the role key', () => {
        expect(run.status).toEqual(2);
        expect(run.stdout).toContain('ehmpathy.prep.DECLAPRACT_PROBE_OWN_KEY');
        expect(run.stdout).not.toContain('DECLAPRACT_PROBE_ROLE_KEY');
      });

      then('the refusal a human reads matches snapshot', () => {
        expect(run.stdout).toContain('--env prep');
        expect(run.stderr).toEqual(run.stdout);
        expect(asTextWithoutAnsi({ text: run.stdout })).toMatchSnapshot('prep access own key absent refusal');
      });
    });
  });

  given('[case9] with prod access: a role key absent under env.prod, beside an own key absent', () => {
    when('[t0] the strict boot runs with prod access (a smoke run)', () => {
      const run = useBeforeAll(async () =>
        runUseKeyrackStrict({
          slug: 'use-keyrack-prod-access',
          files: {
            '.agent/keyrack.yml': [
              'org: ehmpathy',
              'extends:',
              '  - .agent/repo=probepkg/role=agent/keyrack.yml',
              'env.prod:',
              '  - DECLAPRACT_PROBE_OWN_KEY',
            ].join('\n'),
            '.agent/repo=probepkg/role=agent/keyrack.yml':
              'org: ehmpathy\nenv.prod:\n  - DECLAPRACT_PROBE_ROLE_KEY',
          },
          env: {},
          access: 'prod',
        }),
      );

      then('the boot refuses with exit 2 on the own key, named for prod, and never the role key', () => {
        expect(run.status).toEqual(2);
        expect(run.stdout).toContain('ehmpathy.prod.DECLAPRACT_PROBE_OWN_KEY');
        expect(run.stdout).not.toContain('DECLAPRACT_PROBE_ROLE_KEY');
      });

      then('the refusal a human reads matches snapshot', () => {
        expect(run.stdout).toContain('--env prod');
        expect(run.stderr).toEqual(run.stdout);
        expect(asTextWithoutAnsi({ text: run.stdout })).toMatchSnapshot('prod access own key absent refusal');
      });
    });
  });

  given('[case5] an own env section shaped as a record of keys, not a list', () => {
    when('[t0] the strict boot runs', () => {
      const run = useBeforeAll(async () =>
        runUseKeyrackStrict({
          slug: 'use-keyrack-record-section',
          files: {
            '.agent/keyrack.yml': [
              'org: ehmpathy',
              'env.test:',
              '  DECLAPRACT_PROBE_RECORD_KEY: encrypted',
            ].join('\n'),
          },
          env: {},
          access: 'test',
        }),
      );

      then('keyrack declares no key in it, so the gate demands none: exit 0, no refusal', () => {
        expect(run.stdout).not.toContain('DECLAPRACT_PROBE_RECORD_KEY');
        expect(run.status).toEqual(0);
      });

      then('the boot prints naught: the suite boots clean', () => {
        expect(run.stdout).toEqual('');
        expect(run.stderr).toEqual('');
      });
    });
  });

  given('[case6] the own key and the role key both granted (via os.envvar, as in ci)', () => {
    when('[t0] the strict boot runs', () => {
      const run = useBeforeAll(async () =>
        runUseKeyrackStrict({
          slug: 'use-keyrack-keys-granted',
          files: {
            '.agent/keyrack.yml': [
              'org: ehmpathy',
              'extends:',
              `  - ${ROLE_MANIFEST.path}`,
              'env.test:',
              '  - DECLAPRACT_PROBE_OWN_KEY',
            ].join('\n'),
            [ROLE_MANIFEST.path]: ROLE_MANIFEST.text,
          },
          env: {
            DECLAPRACT_PROBE_OWN_KEY: 'probe-own-value',
            DECLAPRACT_PROBE_ROLE_KEY: 'probe-role-value',
          },
          access: 'test',
        }),
      );

      then('the boot proceeds: exit 0, no refusal for either key', () => {
        expect(run.stdout).not.toContain('strictly required');
        expect(run.status).toEqual(0);
      });

      then('the boot prints naught: the suite boots clean', () => {
        expect(run.stdout).toEqual('');
        expect(run.stderr).toEqual('');
      });
    });
  });

  given('[case13][#855][#850] the own key granted, the role key absent (the incident, as one run)', () => {
    when('[t0] the strict boot runs', () => {
      const run = useBeforeAll(async () =>
        runUseKeyrackStrict({
          slug: 'use-keyrack-own-granted-role-absent',
          files: {
            '.agent/keyrack.yml': [
              'org: ehmpathy',
              'extends:',
              `  - ${ROLE_MANIFEST.path}`,
              'env.test:',
              '  - DECLAPRACT_PROBE_OWN_KEY',
            ].join('\n'),
            [ROLE_MANIFEST.path]: ROLE_MANIFEST.text,
          },
          env: { DECLAPRACT_PROBE_OWN_KEY: 'probe-own-value' },
          access: 'test',
        }),
      );

      then('the boot proceeds: exit 0, no refusal, naught printed', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toEqual('');
        expect(run.stderr).toEqual('');
      });
    });

    when('[t1] the strict boot runs, then the child reads both keys from its env', () => {
      const run = useBeforeAll(async () =>
        runUseKeyrackStrict({
          slug: 'use-keyrack-own-granted-role-absent-echo',
          files: {
            '.agent/keyrack.yml': [
              'org: ehmpathy',
              'extends:',
              `  - ${ROLE_MANIFEST.path}`,
              'env.test:',
              '  - DECLAPRACT_PROBE_OWN_KEY',
            ].join('\n'),
            [ROLE_MANIFEST.path]: ROLE_MANIFEST.text,
          },
          env: { DECLAPRACT_PROBE_OWN_KEY: 'probe-own-value' },
          access: 'test',
          echoKeys: ['DECLAPRACT_PROBE_OWN_KEY', 'DECLAPRACT_PROBE_ROLE_KEY'],
        }),
      );

      then('the own key has its granted value after the boot, and the absent role key stays unset', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toEqual('DECLAPRACT_PROBE_OWN_KEY=probe-own-value\nDECLAPRACT_PROBE_ROLE_KEY=<unset>\n');
        expect(run.stderr).toEqual('');
      });
    });
  });

  given('[case15] an own key set in the vault but locked, beside a locked role key', () => {
    when('[t0] the strict boot runs', () => {
      const run = useBeforeAll(async () =>
        runUseKeyrackStrict({
          slug: 'use-keyrack-own-key-locked',
          files: {
            '.agent/keyrack.yml': [
              'org: ehmpathy',
              'extends:',
              `  - ${ROLE_MANIFEST.path}`,
              'env.test:',
              '  - DECLAPRACT_PROBE_OWN_KEY',
            ].join('\n'),
            [ROLE_MANIFEST.path]: ROLE_MANIFEST.text,
          },
          env: {
            HOME: genTempHomeWithLockedSlugs({
              slug: 'use-keyrack-own-key-locked-home',
              slugs: ['ehmpathy.test.DECLAPRACT_PROBE_OWN_KEY', 'ehmpathy.test.DECLAPRACT_PROBE_ROLE_KEY'],
            }),
          },
          access: 'test',
        }),
      );

      then('the boot refuses with exit 2 on the own key, locked, and never the role key', () => {
        expect(run.status).toEqual(2);
        expect(run.stdout).toContain('ehmpathy.test.DECLAPRACT_PROBE_OWN_KEY');
        expect(run.stdout).toContain('status: locked');
        expect(run.stdout).not.toContain('DECLAPRACT_PROBE_ROLE_KEY');
      });

      then('the refusal a human reads matches snapshot', () => {
        expect(run.stdout).toContain('rhx keyrack unlock');
        expect(run.stdout).toContain('status: locked 🔒');
        expect(run.stderr).toEqual(run.stdout);
        expect(asTextWithoutAnsi({ text: run.stdout })).toMatchSnapshot('own key locked refusal');
      });
    });
  });

  given('[case16] the own key granted, the role key set in the vault but locked', () => {
    when('[t0] the strict boot runs', () => {
      const run = useBeforeAll(async () =>
        runUseKeyrackStrict({
          slug: 'use-keyrack-role-key-locked',
          files: {
            '.agent/keyrack.yml': [
              'org: ehmpathy',
              'extends:',
              `  - ${ROLE_MANIFEST.path}`,
              'env.test:',
              '  - DECLAPRACT_PROBE_OWN_KEY',
            ].join('\n'),
            [ROLE_MANIFEST.path]: ROLE_MANIFEST.text,
          },
          env: {
            DECLAPRACT_PROBE_OWN_KEY: 'probe-own-value',
            HOME: genTempHomeWithLockedSlugs({
              slug: 'use-keyrack-role-key-locked-home',
              slugs: ['ehmpathy.test.DECLAPRACT_PROBE_ROLE_KEY'],
            }),
          },
          access: 'test',
        }),
      );

      then('the boot proceeds: exit 0, a locked role key never refuses, naught printed', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toEqual('');
        expect(run.stderr).toEqual('');
      });
    });
  });

  given('[case14] with prep access: the role key absent under env.prep, the own key granted', () => {
    when('[t0] the strict boot runs with prep access', () => {
      const run = useBeforeAll(async () =>
        runUseKeyrackStrict({
          slug: 'use-keyrack-prep-role-absent',
          files: {
            '.agent/keyrack.yml': [
              'org: ehmpathy',
              'extends:',
              '  - .agent/repo=probepkg/role=agent/keyrack.yml',
              'env.prep:',
              '  - DECLAPRACT_PROBE_OWN_KEY',
            ].join('\n'),
            '.agent/repo=probepkg/role=agent/keyrack.yml':
              'org: ehmpathy\nenv.prep:\n  - DECLAPRACT_PROBE_ROLE_KEY',
          },
          env: { DECLAPRACT_PROBE_OWN_KEY: 'probe-own-value' },
          access: 'prep',
        }),
      );

      then('the boot proceeds: exit 0, the role key never refuses under prep', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).not.toContain('DECLAPRACT_PROBE_ROLE_KEY');
      });

      then('the boot prints naught: the suite boots clean', () => {
        expect(run.stdout).toEqual('');
        expect(run.stderr).toEqual('');
      });
    });
  });

  given('[case10] an own key absent in a repo=.this extend, beside an absent role key', () => {
    when('[t0] the strict boot runs', () => {
      const run = useBeforeAll(async () =>
        runUseKeyrackStrict({
          slug: 'use-keyrack-own-extend-key-absent',
          files: {
            '.agent/keyrack.yml': [
              'org: ehmpathy',
              'extends:',
              '  - .agent/repo=.this/role=test/keyrack.yml',
              `  - ${ROLE_MANIFEST.path}`,
              'env.test: null',
            ].join('\n'),
            '.agent/repo=.this/role=test/keyrack.yml': 'org: ehmpathy\nenv.test:\n  - DECLAPRACT_PROBE_OWN_KEY',
            [ROLE_MANIFEST.path]: ROLE_MANIFEST.text,
          },
          env: {},
          access: 'test',
        }),
      );

      then('the boot refuses with exit 2 on the own key, and never the role key', () => {
        expect(run.status).toEqual(2);
        expect(run.stdout).toContain('ehmpathy.test.DECLAPRACT_PROBE_OWN_KEY');
        expect(run.stdout).not.toContain('DECLAPRACT_PROBE_ROLE_KEY');
      });

      then('the refusal a human reads matches snapshot', () => {
        expect(run.stdout).toContain('strictly required');
        expect(run.stderr).toEqual(run.stdout);
        expect(asTextWithoutAnsi({ text: run.stdout })).toMatchSnapshot('repo=.this extend own key absent refusal');
      });
    });
  });

  /**
   * .what = clamps parity for an own key declared only at a reach: the gate refuses it exactly as the
   *         prior bulk strict source did, so the change adds no refusal a repo never saw.
   * .teeth = skip a reach-declared entry in the gate and the template's boot exits 0, unlike the prior.
   */
  given('[case11] an own key declared only at a reach, absent there', () => {
    const files = {
      '.agent/keyrack.yml': [
        'org: ehmpathy',
        'env.test:',
        '  - DECLAPRACT_PROBE_REACH_KEY:',
        '      reaches:',
        '        - probe@example.com',
      ].join('\n'),
    };

    when('[t0] the strict boot runs, and the prior bulk strict source runs over a twin repo', () => {
      const runs = useBeforeAll(async () => {
        // the template's boot
        const run = runUseKeyrackStrict({ slug: 'use-keyrack-own-key-reach-only', files, env: {}, access: 'test' });

        // the prior boot: one bulk strict source over the merged manifest
        const runPrior = runKeyrackBulkStrict({ slug: 'use-keyrack-own-key-reach-only-prior', files });
        return { run, runPrior };
      });

      then('the boot refuses with exit 2 on the reach key, absent', () => {
        expect(runs.run.status).toEqual(2);
        expect(runs.run.stdout).toContain('ehmpathy.test.DECLAPRACT_PROBE_REACH_KEY');
        expect(runs.run.stdout).toContain('strictly required');
      });

      then('the prior boot refused the same key with the same block: parity, no new refusal', () => {
        expect(runs.runPrior.status).toEqual(2);
        expect(asTextWithoutAnsi({ text: runs.runPrior.stdout })).toEqual(asTextWithoutAnsi({ text: runs.run.stdout }));
      });

      then('the refusal a human reads matches snapshot', () => {
        expect(runs.run.stdout).toContain('DECLAPRACT_PROBE_REACH_KEY');
        expect(runs.run.stderr).toEqual(runs.run.stdout);
        expect(asTextWithoutAnsi({ text: runs.run.stdout })).toMatchSnapshot('reach-only own key absent refusal');
      });
    });
  });

  /**
   * .what = clamps the gate's entry read against rhachet's, through rhachet's public sdk: for a
   *         manifest with every entry shape, the gate's key list equals the keys rhachet's bulk strict
   *         source refuses on.
   * .why  = the gate mirrors rhachet's entry parse; a rhachet bump that reads a shape another way
   *         turns this red, so the mirror cannot drift unseen.
   */
  given('[case12] a manifest with every entry shape, an env.all key, and no key granted', () => {
    const text = [
      'org: ehmpathy',
      'env.all:',
      '  - DECLAPRACT_PROBE_ALL_KEY',
      'env.test:',
      '  - DECLAPRACT_PROBE_STRING_KEY',
      '  - key: DECLAPRACT_PROBE_RECORD_KEY',
      '  - DECLAPRACT_PROBE_GRADE_KEY: encrypted',
      '  - DECLAPRACT_PROBE_REACH_KEY:',
      '      reaches:',
      '        - probe@example.com',
    ].join('\n');

    when('[t0] rhachet bulk strict source reads it, and the gate reads it', () => {
      const runPrior = useBeforeAll(async () =>
        runKeyrackBulkStrict({ slug: 'use-keyrack-entry-shapes-differential', files: { '.agent/keyrack.yml': text } }),
      );

      then('the gate names exactly the keys rhachet refuses on', () => {
        expect(runPrior.status).toEqual(2);
        const keysRhachet = getAllKeyNamesFromRefusal({ text: asTextWithoutAnsi({ text: runPrior.stdout }) });
        const keysGate = getAllKeyrackKeyNamesForEnv({ manifests: [{ path: '.agent/keyrack.yml', text }], env: 'test' });
        expect([...new Set(keysRhachet)].sort()).toEqual([...keysGate].sort());
        expect(keysGate).toHaveLength(5);
      });
    });
  });

  given('[case7] two own keys absent', () => {
    when('[t0] the strict boot runs', () => {
      const run = useBeforeAll(async () =>
        runUseKeyrackStrict({
          slug: 'use-keyrack-two-own-keys-absent',
          files: {
            '.agent/keyrack.yml': [
              'org: ehmpathy',
              'env.test:',
              '  - DECLAPRACT_PROBE_OWN_KEY_FIRST',
              '  - DECLAPRACT_PROBE_OWN_KEY_SECOND',
            ].join('\n'),
          },
          env: {},
          access: 'test',
        }),
      );

      then('the boot refuses with exit 2 and names only the first, in manifest order', () => {
        expect(run.status).toEqual(2);
        expect(run.stdout).toContain('DECLAPRACT_PROBE_OWN_KEY_FIRST');
        expect(run.stdout).not.toContain('DECLAPRACT_PROBE_OWN_KEY_SECOND');
      });

      then('the refusal a human reads matches snapshot', () => {
        expect(run.stdout).toContain('ehmpathy.test.DECLAPRACT_PROBE_OWN_KEY_FIRST');
        expect(run.stderr).toEqual(run.stdout);
        expect(asTextWithoutAnsi({ text: run.stdout })).toMatchSnapshot('two own keys absent refusal');
      });
    });
  });

  given('[case8] a manifest with invalid yaml', () => {
    when('[t0] the strict boot runs', () => {
      const run = useBeforeAll(async () =>
        runUseKeyrackStrict({
          slug: 'use-keyrack-invalid-yaml',
          files: { '.agent/keyrack.yml': 'org: ehmpathy\nextends: [unclosed' },
          env: {},
          access: 'test',
        }),
      );

      then('the boot refuses, and the output names the invalid yaml', () => {
        expect(run.status).not.toEqual(0);
        expect(`${run.stdout}${run.stderr}`).toContain('invalid yaml');
      });

      then('the output a human reads matches snapshot, with the temp repo path masked', () => {
        // keyrack names the manifest by its real path, under the temp dir; mask it to the repo root.
        // the yaml library's parse detail (line, column, excerpt, caret, and the blank lines around
        // them) spans lines that break the tree and moves with each yaml bump; mask it to one line
        const text = asTextWithoutAnsi({ text: `${run.stdout}${run.stderr}` })
          .replace(/\/\S*(\/\.agent\/keyrack\.yml)/g, '<repo>$1')
          .replace(/(cause: YAMLParseError): [\s\S]*?\^\n+/g, '$1: <yaml parse detail>\n')
          .replace(/\n+$/, '\n');
        expect(text).toContain('path: <repo>/.agent/keyrack.yml');
        expect(text).toContain('cause: YAMLParseError: <yaml parse detail>\n      └─ ran:');
        expect(text).not.toMatch(/\n\n$/);
        expect(text).not.toContain('/tmp/');
        expect(text).toMatchSnapshot('invalid yaml refusal');
      });
    });
  });
});
