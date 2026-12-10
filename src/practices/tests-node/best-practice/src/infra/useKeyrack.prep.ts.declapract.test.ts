import type { execFileSync } from 'node:child_process';

import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { getError, given, then, when } from 'test-fns';

import {
  exportAwsCredentialsFromSsoProfile,
  getOneAwsSsoProfileFromEnv,
  getOneKeyrackEnvForAcceptance,
  isAwsAuthDeclared,
  spliceAwsStaticCredsIntoEnv,
  useKeyrack,
} from './useKeyrack.prep';

/**
 * .what = clamps the two human-faced paths of the useKeyrack aws credential export: the failure
 *         path a consumer on a stale/absent sso login actually reads, and the all-clear path.
 * .why  = the export runs at jest-setup load (via useKeyrack) in every consumer, so its error is
 *         the first output a surfer on a dead login reads. per `rule.forbid.friction-hazards` the
 *         human-faced error path must be snapped, so a regression of the message (or of the profile
 *         interpolation) reddens.
 * .teeth = the failure case asserts a ConstraintError (exit 2, caller-must-fix), the fix named, and
 *          the real cause preserved on the chain. revert the helper's throw to a bare `Error` and the
 *          `instanceof ConstraintError` assertion reddens (r2.n1). the all-clear case proves only the
 *          `export KEY=VALUE` lines parse, so a garbled line cannot silently seed a wrong cred.
 * .note = the `.declapract.test.ts` suffix is this repo's unit-test marker (jest.unit.config's
 *         testMatch is `**\/*.declapract.test.ts`), not a claim that a `useKeyrack.declapract.ts`
 *         declaration exists. the subject is the collocated template util (`./useKeyrack.prep.ts`), the
 *         injectable leaves the one-line `useKeyrack` orchestrator composes; declapract's compile
 *         step strips `.declapract.test.ts` (+ `.snap`) before publish, so this file is neither
 *         shipped nor applied to a consumer even though it sits inside `best-practice/`.
 */

// a stub in the shape execFileSync returns (a utf8 string). the cast is the sanctioned
// external-boundary idiom — execFileSync is heavily overloaded, so a test double is cast once here.
const asExec = (fn: () => string): typeof execFileSync =>
  fn as unknown as typeof execFileSync;

// the same cast for a stub that reads the options the export passes to `exec`
const asExecThatReadsOptions = (
  fn: (cmd: string, args: string[], options: { env?: NodeJS.ProcessEnv }) => string,
): typeof execFileSync => fn as unknown as typeof execFileSync;

/**
 * .what = an error in the shape execFileSync throws: a message plus the fields node sets on it
 * .why  = the export's fault classifier reads `code`, `signal`, and `status`; a fixture that sets
 *         each one proves which fault reads as a stall and which rethrows as is
 */
const asExecError = (input: {
  message: string;
  fields: { status?: number | null; signal?: string | null; code?: string };
}): Error => Object.assign(new Error(input.message), input.fields);

describe('exportAwsCredentialsFromSsoProfile', () => {
  given('[case1] the aws cli fails (a stale or absent sso login)', () => {
    const execThatFails = asExec(() => {
      throw asExecError({
        message: 'The SSO session associated with this profile has expired',
        fields: { status: 255, signal: null },
      });
    });

    when('[t0] the export runs against the failed cli', () => {
      const error = getError(() =>
        exportAwsCredentialsFromSsoProfile(
          { profile: 'my-sso-profile' },
          { exec: execThatFails },
        ),
      );

      then('it throws a ConstraintError (caller-must-fix, exit 2)', () => {
        expect(error).toBeInstanceOf(ConstraintError);
      });

      then('the message names the fix + the exact profile', () => {
        expect(error.message).toContain(
          "failed to export aws credentials from sso profile 'my-sso-profile'",
        );
        expect(error.message).toContain(
          'run: aws sso login --profile my-sso-profile',
        );
      });

      then('the real cause is preserved on the chain (not swallowed)', () => {
        expect((error as Error).cause).toBeInstanceOf(Error);
        expect(((error as Error).cause as Error).message).toContain(
          'SSO session',
        );
      });

      then('the human-faced message matches snapshot', () => {
        expect(error).toBeInstanceOf(ConstraintError);
        expect(error.message).toMatchSnapshot('credential-export failure message');
      });
    });
  });

  given('[case2] the aws cli returns a valid env-format credential block', () => {
    const execThatSucceeds = asExec(
      () =>
        [
          'export AWS_ACCESS_KEY_ID=AKIAEXAMPLE',
          'export AWS_SECRET_ACCESS_KEY=secretExampleValue',
          'export AWS_SESSION_TOKEN=sessionExampleToken',
          '', // a final blank line the cli emits — must be ignored, not seed an empty key
        ].join('\n'),
    );

    when('[t0] the export runs against the valid cli', () => {
      const creds = exportAwsCredentialsFromSsoProfile(
        { profile: 'my-sso-profile' },
        { exec: execThatSucceeds },
      );

      then('only the three export lines parse into the record', () => {
        expect(creds).toEqual({
          AWS_ACCESS_KEY_ID: 'AKIAEXAMPLE',
          AWS_SECRET_ACCESS_KEY: 'secretExampleValue',
          AWS_SESSION_TOKEN: 'sessionExampleToken',
        });
      });

      then('the parsed record matches snapshot', () => {
        expect(Object.keys(creds).length).toBeGreaterThan(0);
        expect(creds).toMatchSnapshot('credential-export all-clear record');
      });
    });
  });

  given('[case3] the aws cli stalls past its timeout (a busy host) (#784 #788 #806)', () => {
    const execThatStalls = asExec(() => {
      throw asExecError({
        message: 'spawnSync aws ETIMEDOUT',
        fields: { status: null, signal: 'SIGTERM', code: 'ETIMEDOUT' },
      });
    });

    when('[t0] the export runs against the stalled cli', () => {
      const error = getError(() =>
        exportAwsCredentialsFromSsoProfile(
          { profile: 'my-sso-profile' },
          { exec: execThatStalls },
        ),
      );

      then('it throws a MalfunctionError that names the stall, never a stale login', () => {
        // a stall must name the stall: read as a stale login, it sends the human to re-login for naught
        expect(error).toBeInstanceOf(MalfunctionError);
        expect(error.message).toContain('stalled past 30s');
        expect(error.message).toContain('not a stale login');
        expect(error.message).not.toContain('aws sso login');
        // the export runs once in globalSetup, before any worker forks, so a worker cap cannot help
        expect(error.message).not.toContain('maxWorkers');
        expect(error.message).toContain('aws sts get-caller-identity --profile my-sso-profile');
      });

      then('the human-faced message matches snapshot', () => {
        expect(error).toBeInstanceOf(MalfunctionError);
        expect(error.message).toMatchSnapshot('credential-export stall message');
      });
    });
  });

  given('[case4] the spawn itself faults (no aws cli on PATH) (#788)', () => {
    const spawnFault = asExecError({
      message: 'spawnSync aws ENOENT',
      fields: { code: 'ENOENT' },
    });
    const execThatCannotSpawn = asExec(() => {
      throw spawnFault;
    });

    when('[t0] the export runs', () => {
      const error = getError(() =>
        exportAwsCredentialsFromSsoProfile(
          { profile: 'my-sso-profile' },
          { exec: execThatCannotSpawn },
        ),
      );

      then('it rethrows the fault as is, never as a caller-fix ConstraintError', () => {
        expect(error).toBe(spawnFault);
        expect(error).not.toBeInstanceOf(ConstraintError);
      });
    });
  });

  given('[case5] the cli is killed by a signal with no timeout (an oom kill, a ctrl-c)', () => {
    const killFault = asExecError({
      message: 'spawnSync aws SIGKILL',
      fields: { status: null, signal: 'SIGKILL' },
    });
    const execThatIsKilled = asExec(() => {
      throw killFault;
    });

    when('[t0] the export runs', () => {
      const error = getError(() =>
        exportAwsCredentialsFromSsoProfile(
          { profile: 'my-sso-profile' },
          { exec: execThatIsKilled },
        ),
      );

      then('it rethrows the kill as is, never as a stall nor a stale login', () => {
        expect(error).toBe(killFault);
        expect(error.message).not.toContain('stalled past');
        expect(error).not.toBeInstanceOf(ConstraintError);
      });
    });
  });

  /**
   * .what = clamps #916 [i2]: the export's child env never carries the ec2 metadata bar.
   * .why  = a bar the parent env already set would fail an imds profile's export, and the failure reads
   *         as a stale login. the child gets its own env, so the bar is off it whatever the parent set.
   * .teeth = pass the caller's env as is, with no strip, and [case6][t0] reddens.
   */
  given('[case6] a parent env that already bars the ec2 metadata service', () => {
    when('[t0] the export runs', () => {
      const env: NodeJS.ProcessEnv = {
        AWS_EC2_METADATA_DISABLED: 'true',
        AWS_REGION: 'us-east-1',
      };
      const envsSeenByChild: Array<NodeJS.ProcessEnv | undefined> = [];
      const execThatLogsEnv = asExecThatReadsOptions((_cmd, _args, options) => {
        envsSeenByChild.push(options.env);
        return 'export AWS_ACCESS_KEY_ID=AKIAEXAMPLE';
      });
      exportAwsCredentialsFromSsoProfile(
        { profile: 'my-sso-profile' },
        { exec: execThatLogsEnv, env },
      );

      then('the child env has no bar, and keeps the other keys', () => {
        expect(envsSeenByChild).toHaveLength(1);
        expect(envsSeenByChild[0]).not.toHaveProperty('AWS_EC2_METADATA_DISABLED');
        expect(envsSeenByChild[0]).toHaveProperty('AWS_REGION', 'us-east-1');
      });

      then('the caller env is untouched', () => {
        expect(env.AWS_EC2_METADATA_DISABLED).toEqual('true');
      });
    });
  });
});

/**
 * .what = clamps the shared aws-sdk-v2 auth guard: after a splice, the static creds are in env and
 *         AWS_PROFILE is removed.
 * .why  = aws-sdk v2 prefers AWS_PROFILE over static creds when both are set, so a splice that left
 *         AWS_PROFILE in place would auth against no target -- the exact #586 gap. both jest envs
 *         share this one guard (via useKeyrack), so the clamp protects every consumer that invokes
 *         lambdas in tests.
 * .teeth = drop the `delete context.env.AWS_PROFILE` line and [t0]'s "AWS_PROFILE is removed"
 *          assertion reddens; drop the `AWS_` allowlist and [case2]'s "a non-AWS key is not
 *          spliced" assertion reddens.
 */
describe('spliceAwsStaticCredsIntoEnv', () => {
  given('[case1] a profile is set and the export returns creds', () => {
    const exportCredsStub = () => ({
      AWS_ACCESS_KEY_ID: 'AKIAEXAMPLE',
      AWS_SECRET_ACCESS_KEY: 'secretExampleValue',
      AWS_SESSION_TOKEN: 'sessionExampleToken',
    });

    when('[t0] the splice runs against an env that carries AWS_PROFILE and AWS_DEFAULT_PROFILE', () => {
      const env: NodeJS.ProcessEnv = {
        AWS_PROFILE: 'my-sso-profile',
        AWS_DEFAULT_PROFILE: 'my-sso-profile',
      };
      spliceAwsStaticCredsIntoEnv(
        { profile: 'my-sso-profile' },
        { env, exportCreds: exportCredsStub },
      );

      then('the static creds are spliced into env', () => {
        expect(env.AWS_ACCESS_KEY_ID).toEqual('AKIAEXAMPLE');
        expect(env.AWS_SECRET_ACCESS_KEY).toEqual('secretExampleValue');
        expect(env.AWS_SESSION_TOKEN).toEqual('sessionExampleToken');
      });

      then('AWS_PROFILE is removed (so v2 uses the static creds, not the profile)', () => {
        expect(env.AWS_PROFILE).toBeUndefined();
      });

      then('AWS_DEFAULT_PROFILE is removed too, as the static-creds path already does (#788)', () => {
        expect(env.AWS_DEFAULT_PROFILE).toBeUndefined();
      });
    });
  });

  given('[case2] the export returns a non-AWS key alongside the aws creds', () => {
    // an allowlist splices only `AWS_`-prefixed keys, so a stray/non-cred key the export
    // may emit (a shell var, an injected line) cannot leak into the process env.
    const exportCredsStub = () =>
      ({
        AWS_ACCESS_KEY_ID: 'AKIAEXAMPLE',
        AWS_SECRET_ACCESS_KEY: 'secretExampleValue',
        AWS_SESSION_TOKEN: 'sessionExampleToken',
        PATH: '/malicious/override',
      }) as unknown as Record<string, string>;

    when('[t0] the splice runs', () => {
      const env: NodeJS.ProcessEnv = { PATH: '/usr/bin' };
      spliceAwsStaticCredsIntoEnv(
        { profile: 'my-sso-profile' },
        { env, exportCreds: exportCredsStub },
      );

      then('the aws creds are spliced', () => {
        expect(env.AWS_ACCESS_KEY_ID).toEqual('AKIAEXAMPLE');
        expect(env.AWS_SESSION_TOKEN).toEqual('sessionExampleToken');
      });

      then('a non-AWS key is not spliced (the allowlist holds; PATH is untouched)', () => {
        // teeth: drop the `key.startsWith('AWS_')` allowlist and this reddens — PATH would be
        // clobbered to '/malicious/override'.
        expect(env.PATH).toEqual('/usr/bin');
      });
    });
  });
});

/**
 * .what = clamps the #564 guard: the sso-profile reader throws a ConstraintError that names the
 *         keyrack fix, so a consumer whose `.agent/keyrack.yml` never declares AWS_PROFILE is told
 *         exactly what to add, not blamed on keyrack.source.
 * .why  = the practice cannot ship the consumer's keyrack.yml (gitignored, consumer-local), so the
 *         guard's error is the fix-forward (`rule.require.errors-name-the-fix`). the guard runs at
 *         jest-setup load (via useKeyrack) in every aws consumer, so its error is the first output a
 *         consumer on an undeclared manifest reads.
 * .teeth = revert the throw to the bare `'AWS_PROFILE not set. keyrack.source() should have set it.'`
 *          and the "names .agent/keyrack.yml" assertion reddens (the old message named no key).
 */
describe('getOneAwsSsoProfileFromEnv', () => {
  given('[case1] AWS_PROFILE is absent from env', () => {
    when('[t0] the profile is read', () => {
      const error = getError(() => getOneAwsSsoProfileFromEnv({}, { env: {} }));

      then('it throws a ConstraintError (caller-must-fix, exit 2)', () => {
        expect(error).toBeInstanceOf(ConstraintError);
      });

      then('the message names the fix: declare AWS_PROFILE in .agent/keyrack.yml', () => {
        expect(error.message).toContain('AWS_PROFILE');
        expect(error.message).toContain('.agent/keyrack.yml');
      });

      then('the human-faced message, context block included, matches snapshot', () => {
        // the first output a consumer on an undeclared manifest reads, so a reword must show in review
        expect(error).toBeInstanceOf(ConstraintError);
        expect(error.message).toMatchSnapshot('AWS_PROFILE absent message');
      });
    });
  });

  given('[case2] AWS_PROFILE is set in env', () => {
    when('[t0] the profile is read', () => {
      const profile = getOneAwsSsoProfileFromEnv(
        {},
        { env: { AWS_PROFILE: 'my-sso-profile' } },
      );

      then('it returns the profile', () => {
        expect(profile).toEqual('my-sso-profile');
      });
    });
  });
});

/**
 * .what = clamps the aws-auth gate: only an `awsAccountId:` KEY with a value declares an aws account.
 * .why  = the gate decides the ec2 metadata bar and strict keyrack mode. a text match answered yes
 *         for a comment or a longer key, which forced strict mode where no aws account exists.
 * .teeth = restore `text.includes('awsAccountId')` and the comment-only and longer-key cases redden.
 */
describe('isAwsAuthDeclared', () => {
  const TEST_CASES: Array<{
    description: string;
    given: { useYmlText: string | null };
    expect: { output: boolean };
  }> = [
    {
      description: 'a comment that names the key alone declares no account',
      given: { useYmlText: 'useCase: npm-package\n# awsAccountId: 123\n' },
      expect: { output: false },
    },
    {
      description: 'a longer key that starts with the name declares no account',
      given: { useYmlText: "variables:\n  awsAccountIdLegacy: '123'\n" },
      expect: { output: false },
    },
    {
      description: 'an inline value under variables declares an account',
      given: { useYmlText: "variables:\n  awsAccountId: '123'\n" },
      expect: { output: true },
    },
    {
      description: 'an absent file declares no account',
      given: { useYmlText: null },
      expect: { output: false },
    },
    {
      description: 'a nested per-access map declares an account',
      given: {
        useYmlText:
          "variables:\n  awsAccountId:\n    prep: '123456789012'\n    prod: '123456789012'\n",
      },
      expect: { output: true },
    },
    {
      description: 'a nested map after a comment line declares an account',
      given: {
        useYmlText: "variables:\n  awsAccountId:\n    # per access\n    prep: '123'\n",
      },
      expect: { output: true },
    },
    {
      description: 'a key with an empty value and no block declares no account',
      given: { useYmlText: "variables:\n  awsAccountId: ''\n  projectName: x\n" },
      expect: { output: false },
    },
    {
      description: 'a key with only a comment after the colon and no block declares no account',
      given: { useYmlText: 'variables:\n  awsAccountId: # todo\n  projectName: x\n' },
      expect: { output: false },
    },
  ];

  TEST_CASES.forEach((thisCase) =>
    given(`[case] ${thisCase.description}`, () => {
      when('[t0] the use file is read for an aws account', () => {
        then('it answers whether aws auth is declared', () => {
          expect(isAwsAuthDeclared(thisCase.given)).toEqual(thisCase.expect.output);
        });
      });
    }),
  );
});

/**
 * .what = clamps #611/#612: when the repo declares aws auth, useKeyrack bars the ec2 metadata service
 *         and sources keyrack strict, so an absent credential fails loud instead of a silent fall to
 *         the box's instance role.
 * .why  = on a dev box with no AWS_PROFILE, the sdk credential chain reached the ec2 instance role, so
 *         a suite passed against resources it never meant to touch.
 * .teeth = drop the `AWS_EC2_METADATA_DISABLED` line and [case1]/[case3] redden; drop the strict-mode
 *          gate and [case1]'s mode assertion reddens; widen the bar past the aws gate and [case2] reddens.
 *
 * .what = clamps #916 ([case6]): the bar is absent at the cred export and present after it. it cites
 *         [i1] (the bar is set on return, with no profile key left) and [i2] (the export never runs
 *         under a bar useKeyrack set) of `1.vision.experience.case=_.md`.
 * .why  = on an ehmpath host the keyrack profile reads its creds from the ec2 metadata service
 *         (`credential_source = Ec2InstanceMetadata`), so an aws child that inherits the bar fails
 *         the export itself.
 * .teeth = move the bar line above the export and [case6][t0] reddens at the call-time read. the
 *          order is depth: the export child's own env, clamped in `exportAwsCredentialsFromSsoProfile`
 *          [case6], is the guard the real export rests on, and [t2] clamps that `useKeyrack` hands
 *          the export the env it mutates.
 */
describe('useKeyrack', () => {
  // an in-memory view of the two files useKeyrack reads, so the gate runs with no fs boundary
  const asReadText =
    (files: Record<string, string>) =>
    (input: { path: string }): string | null =>
      files[input.path] ?? null;
  const KEYRACK_YML = '/repo/.agent/keyrack.yml';
  const USE_YML = '/repo/declapract.use.yml';

  // a keyrack stub that records each source call
  const genKeyrackStub = () => {
    const calls: Array<{ env: string; owner: string; mode?: string }> = [];
    return {
      calls,
      keyrack: {
        source: (input: { env: string; owner: string; mode?: 'strict' | 'lenient' }) => {
          calls.push(input);
        },
      },
    };
  };

  given('[case1] a repo that declares an aws account, with no static creds in env', () => {
    when('[t0] useKeyrack runs with test access', () => {
      const env: NodeJS.ProcessEnv = { AWS_PROFILE: 'my-sso-profile' };
      const stub = genKeyrackStub();
      useKeyrack(
        { env: 'test' },
        {
          env,
          cwd: '/repo',
          keyrack: stub.keyrack,
          readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'awsAccountId: 123' }),
          exportCreds: () => ({ AWS_ACCESS_KEY_ID: 'AKIAEXAMPLE' }),
        },
      );

      then('the ec2 metadata service is barred, so the instance role cannot stand in', () => {
        expect(env.AWS_EC2_METADATA_DISABLED).toEqual('true');
      });

      then('keyrack is sourced strict, so an absent key fails loud', () => {
        expect(stub.calls).toEqual([{ env: 'test', owner: 'ehmpath', mode: 'strict' }]);
      });

      then('the sso profile creds are spliced in, and AWS_PROFILE is removed', () => {
        expect(env.AWS_ACCESS_KEY_ID).toEqual('AKIAEXAMPLE');
        expect(env.AWS_PROFILE).toBeUndefined();
      });
    });
  });

  given('[case2] a repo that declares no aws account', () => {
    when('[t0] useKeyrack runs', () => {
      const env: NodeJS.ProcessEnv = {};
      const stub = genKeyrackStub();
      useKeyrack(
        { env: 'test' },
        {
          env,
          cwd: '/repo',
          keyrack: stub.keyrack,
          readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'useCase: npm-package' }),
        },
      );

      then('the metadata service is left alone', () => {
        expect(env.AWS_EC2_METADATA_DISABLED).toBeUndefined();
      });

      then('keyrack is sourced in the caller mode (lenient by default)', () => {
        expect(stub.calls).toEqual([{ env: 'test', owner: 'ehmpath', mode: 'lenient' }]);
      });
    });
  });

  given('[case3] a repo that declares an aws account, with static creds already in env', () => {
    when('[t0] useKeyrack runs', () => {
      const env: NodeJS.ProcessEnv = {
        AWS_ACCESS_KEY_ID: 'AKIASHELL',
        AWS_PROFILE: 'my-sso-profile',
      };
      useKeyrack(
        { env: 'test' },
        {
          env,
          cwd: '/repo',
          keyrack: genKeyrackStub().keyrack,
          readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'awsAccountId: 123' }),
        },
      );

      then('the metadata service is still barred', () => {
        expect(env.AWS_EC2_METADATA_DISABLED).toEqual('true');
      });

      then('AWS_PROFILE is cleared so the sdk prefers the static creds', () => {
        expect(env.AWS_PROFILE).toBeUndefined();
        expect(env.AWS_ACCESS_KEY_ID).toEqual('AKIASHELL');
      });
    });

    when('[t1] useKeyrack runs a second time on the same env', () => {
      const env: NodeJS.ProcessEnv = { AWS_ACCESS_KEY_ID: 'AKIASHELL' };
      const context = {
        env,
        cwd: '/repo',
        keyrack: genKeyrackStub().keyrack,
        readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'awsAccountId: 123' }),
      };
      useKeyrack({ env: 'test' }, context);
      const after1 = { ...env };
      useKeyrack({ env: 'test' }, context);

      then('the second run changes zero keys (idempotent)', () => {
        expect(env).toEqual(after1);
      });
    });
  });

  given('[case5] a repo whose use.yml names awsAccountId only in a comment', () => {
    when('[t0] useKeyrack runs', () => {
      const env: NodeJS.ProcessEnv = {};
      const stub = genKeyrackStub();
      useKeyrack(
        { env: 'test' },
        {
          env,
          cwd: '/repo',
          keyrack: stub.keyrack,
          readText: asReadText({
            [KEYRACK_YML]: 'org: ehmpathy',
            [USE_YML]: 'useCase: npm-package\n# awsAccountId: 123',
          }),
        },
      );

      then('the gate reads the key, not the text: no bar, lenient mode', () => {
        expect(env.AWS_EC2_METADATA_DISABLED).toBeUndefined();
        expect(stub.calls).toEqual([{ env: 'test', owner: 'ehmpath', mode: 'lenient' }]);
      });
    });
  });

  given('[case4] an unattended ci runner', () => {
    when('[t0] useKeyrack runs', () => {
      const env: NodeJS.ProcessEnv = { CI: 'true' };
      const stub = genKeyrackStub();
      useKeyrack(
        { env: 'test' },
        {
          env,
          cwd: '/repo',
          keyrack: stub.keyrack,
          readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'awsAccountId: 123' }),
        },
      );

      then('keyrack and the metadata bar are skipped, as before', () => {
        expect(stub.calls).toEqual([]);
        expect(env.AWS_EC2_METADATA_DISABLED).toBeUndefined();
      });
    });
  });

  given('[case6] a repo that declares an aws account, on a profile whose creds come from imds', () => {
    when('[t0] useKeyrack runs with no static creds in env', () => {
      const env: NodeJS.ProcessEnv = { AWS_PROFILE: 'my-sso-profile' };
      const barAtExport: Array<string | undefined> = [];
      useKeyrack(
        { env: 'test' },
        {
          env,
          cwd: '/repo',
          keyrack: genKeyrackStub().keyrack,
          readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'awsAccountId: 123' }),
          // read the env at call time: the order proof, since the strip clamps the child's own env
          exportCreds: () => {
            barAtExport.push(env.AWS_EC2_METADATA_DISABLED);
            return { AWS_ACCESS_KEY_ID: 'AKIAEXAMPLE' };
          },
        },
      );

      then('the export ran once, with no bar in its env', () => {
        expect(barAtExport).toEqual([undefined]);
      });

      then('the bar is present after the export', () => {
        expect(env.AWS_EC2_METADATA_DISABLED).toEqual('true');
        expect(env.AWS_ACCESS_KEY_ID).toEqual('AKIAEXAMPLE');
        expect(env.AWS_PROFILE).toBeUndefined();
      });
    });

    when('[t1] static creds are already in env', () => {
      const env: NodeJS.ProcessEnv = { AWS_ACCESS_KEY_ID: 'AKIASHELL' };
      const exportedProfiles: string[] = [];
      useKeyrack(
        { env: 'test' },
        {
          env,
          cwd: '/repo',
          keyrack: genKeyrackStub().keyrack,
          readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'awsAccountId: 123' }),
          exportCreds: (input) => {
            exportedProfiles.push(input.profile);
            return { AWS_ACCESS_KEY_ID: 'AKIAOTHER' };
          },
        },
      );

      then('no export runs, and the bar is set', () => {
        expect(exportedProfiles).toEqual([]);
        expect(env.AWS_EC2_METADATA_DISABLED).toEqual('true');
      });
    });

    when('[t2] the parent env already carries the bar, and no static creds', () => {
      const env: NodeJS.ProcessEnv = {
        AWS_PROFILE: 'my-sso-profile',
        AWS_EC2_METADATA_DISABLED: 'true',
      };
      const barsSeenByChild: Array<string | undefined> = [];
      useKeyrack(
        { env: 'test' },
        {
          env,
          cwd: '/repo',
          keyrack: genKeyrackStub().keyrack,
          readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'awsAccountId: 123' }),
          exportCreds: (_input, exportContext) => {
            barsSeenByChild.push(exportContext?.env?.AWS_EC2_METADATA_DISABLED);
            return { AWS_ACCESS_KEY_ID: 'AKIAEXAMPLE' };
          },
        },
      );

      then('useKeyrack hands the export its own env, the one it mutates', () => {
        expect(barsSeenByChild).toEqual(['true']);
      });

      then('the creds are spliced, the profile is gone, and the bar is set', () => {
        expect(env.AWS_ACCESS_KEY_ID).toEqual('AKIAEXAMPLE');
        expect(env.AWS_PROFILE).toBeUndefined();
        expect(env.AWS_EC2_METADATA_DISABLED).toEqual('true');
      });
    });

    when('[t3] useKeyrack runs a second time after the export', () => {
      const env: NodeJS.ProcessEnv = { AWS_PROFILE: 'my-sso-profile' };
      const exportedProfiles: string[] = [];
      const context = {
        env,
        cwd: '/repo',
        keyrack: genKeyrackStub().keyrack,
        readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'awsAccountId: 123' }),
        exportCreds: (input: { profile: string }) => {
          exportedProfiles.push(input.profile);
          return { AWS_ACCESS_KEY_ID: 'AKIAEXAMPLE' };
        },
      };
      useKeyrack({ env: 'test' }, context);
      const after1 = { ...env };
      useKeyrack({ env: 'test' }, context);

      then('the first call exported once, and the second exports no more', () => {
        expect(exportedProfiles).toEqual(['my-sso-profile']);
      });

      then('the second run changes zero keys (idempotent)', () => {
        expect(env).toEqual(after1);
      });
    });

    when('[t4] the export fails', () => {
      const env: NodeJS.ProcessEnv = { AWS_PROFILE: 'my-sso-profile' };
      const error = getError(() =>
        useKeyrack(
          { env: 'test' },
          {
            env,
            cwd: '/repo',
            keyrack: genKeyrackStub().keyrack,
            readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'awsAccountId: 123' }),
            exportCreds: () => {
              throw new Error('stale sso login');
            },
          },
        ),
      );

      then('the failure reaches the caller', () => {
        expect(error).toBeInstanceOf(Error);
        expect((error as Error).message).toContain('stale sso login');
      });

      then('the process is still barred, so a caller that carries on never meets the instance role', () => {
        expect(env.AWS_EC2_METADATA_DISABLED).toEqual('true');
      });
    });
  });
});

/**
 * .what = clamps #917: useKeyrack pins ACCESS on every access, `test` included.
 * .why  = with ACCESS unset, sdk-environment falls to the aws account alias, which reads a test
 *         account shared with prep as `prep`; test creds then aim at prep config. an operator command
 *         that calls useKeyrack bare must read test config, never prep.
 * .teeth = restore `if (env !== 'test')` before the pin and [case1] and [case2] redden.
 */
describe('useKeyrack, the ACCESS pin', () => {
  const asReadText =
    (files: Record<string, string>) =>
    (input: { path: string }): string | null =>
      files[input.path] ?? null;
  const KEYRACK_YML = '/repo/.agent/keyrack.yml';
  const USE_YML = '/repo/declapract.use.yml';
  const keyrackStub = { source: () => undefined };

  given('[case1] a bare call with ACCESS unset', () => {
    when('[t0] useKeyrack runs', () => {
      const env: NodeJS.ProcessEnv = {};
      useKeyrack(undefined, {
        env,
        cwd: '/repo',
        keyrack: keyrackStub,
        readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'useCase: npm-package' }),
      });

      then('ACCESS is pinned to test', () => {
        expect(env.ACCESS).toEqual('test');
      });
    });
  });

  given('[case2] an explicit test access', () => {
    when('[t0] useKeyrack runs with env test', () => {
      const env: NodeJS.ProcessEnv = {};
      useKeyrack(
        { env: 'test' },
        {
          env,
          cwd: '/repo',
          keyrack: keyrackStub,
          readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'useCase: npm-package' }),
        },
      );

      then('ACCESS is pinned to test', () => {
        expect(env.ACCESS).toEqual('test');
      });
    });
  });

  given('[case3] ACCESS=prep in the env', () => {
    when('[t0] a bare call runs', () => {
      const env: NodeJS.ProcessEnv = { ACCESS: 'prep' };
      const envsSourced: string[] = [];
      useKeyrack(undefined, {
        env,
        cwd: '/repo',
        keyrack: { source: (input) => void envsSourced.push(input.env) },
        readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'useCase: npm-package' }),
      });

      then('keyrack sources prep and ACCESS stays prep', () => {
        expect(envsSourced).toEqual(['prep']);
        expect(env.ACCESS).toEqual('prep');
      });
    });
  });

  given('[case4] a repo that declares no keyrack manifest', () => {
    when('[t0] a bare call runs', () => {
      const env: NodeJS.ProcessEnv = {};
      useKeyrack(undefined, {
        env,
        cwd: '/repo',
        keyrack: keyrackStub,
        readText: asReadText({ [USE_YML]: 'useCase: npm-package' }),
      });

      then('ACCESS is left unset: no keyrack creds were sourced, so no access is claimed', () => {
        expect(env.ACCESS).toBeUndefined();
      });
    });
  });

  given('[case5] an unattended ci runner, as a ci schema provision runs the connection config', () => {
    when('[t0] a bare call runs with the workflow ACCESS=prep', () => {
      const env: NodeJS.ProcessEnv = { CI: 'true', ACCESS: 'prep' };
      useKeyrack(undefined, {
        env,
        cwd: '/repo',
        keyrack: keyrackStub,
        readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'awsAccountId: 123' }),
      });

      then('ACCESS stays what the workflow set', () => {
        expect(env.ACCESS).toEqual('prep');
      });
    });

    when('[t1] a bare call runs with no ACCESS', () => {
      const env: NodeJS.ProcessEnv = { CI: 'true' };
      useKeyrack(undefined, {
        env,
        cwd: '/repo',
        keyrack: keyrackStub,
        readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'useCase: npm-package' }),
      });

      then('ACCESS is left unset, for the workflow to own', () => {
        expect(env.ACCESS).toBeUndefined();
      });
    });
  });

  given('[case6] strict keyrack refuses: a key is unfilled under declared aws auth', () => {
    when('[t0] a bare call runs', () => {
      const env: NodeJS.ProcessEnv = {};
      const refusal = new Error('some keys were not granted, yet are strictly required');
      const modesSourced: Array<string | undefined> = [];
      const error = getError(() =>
        useKeyrack(undefined, {
          env,
          cwd: '/repo',
          keyrack: {
            source: (input) => {
              modesSourced.push(input.mode);
              throw refusal;
            },
          },
          readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'awsAccountId: 123' }),
        }),
      );

      then('keyrack was sourced strict', () => {
        expect(modesSourced).toEqual(['strict']);
      });

      then("keyrack's refusal reaches the caller unchanged, before any access is pinned", () => {
        expect(error).toBe(refusal);
        expect(env.ACCESS).toBeUndefined();
        expect(env.AWS_EC2_METADATA_DISABLED).toBeUndefined();
      });
    });
  });

  given('[case7] ACCESS names no known access', () => {
    when('[t0] a bare call runs with ACCESS=dev', () => {
      const env: NodeJS.ProcessEnv = { ACCESS: 'dev' };
      const envsSourced: string[] = [];
      const error = getError(() =>
        useKeyrack(undefined, {
          env,
          cwd: '/repo',
          keyrack: { source: (input) => void envsSourced.push(input.env) },
          readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'useCase: npm-package' }),
        }),
      );

      then('it throws a ConstraintError that names the value and the valid ones', () => {
        expect(error).toBeInstanceOf(ConstraintError);
        expect(error.message).toContain('ACCESS=dev is not a known access');
        expect(error.message).toContain('set ACCESS=test|prep|prod');
        expect(error.message).toMatchSnapshot('useKeyrack unknown access message');
      });

      then('keyrack is never sourced, and ACCESS is not re-pinned', () => {
        expect(envsSourced).toEqual([]);
        expect(env.ACCESS).toEqual('dev');
      });
    });

    when('[t1] a bare call runs on a ci runner with ACCESS=dev', () => {
      const env: NodeJS.ProcessEnv = { CI: 'true', ACCESS: 'dev' };

      then('it skips as ci always does, and does not throw', () => {
        expect(() =>
          useKeyrack(undefined, {
            env,
            cwd: '/repo',
            keyrack: keyrackStub,
            readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'useCase: npm-package' }),
          }),
        ).not.toThrow();
        expect(env.ACCESS).toEqual('dev');
      });
    });

    when('[t2] a bare call runs in a repo with no keyrack manifest and ACCESS=dev', () => {
      const env: NodeJS.ProcessEnv = { ACCESS: 'dev' };

      then('it skips as before, and does not throw', () => {
        expect(() =>
          useKeyrack(undefined, {
            env,
            cwd: '/repo',
            keyrack: keyrackStub,
            readText: asReadText({ [USE_YML]: 'useCase: npm-package' }),
          }),
        ).not.toThrow();
        expect(env.ACCESS).toEqual('dev');
      });
    });
  });
});

/**
 * .what = clamps #651: a cloud acceptance run names the access it targets, or stops at once.
 * .why  = the silent `ACCESS ?? 'test'` fallback pulled test-access credentials for a run that acts on
 *         prep resources, and the run hung rather than failed.
 * .teeth = restore the silent fallback and [case3] reddens (no throw).
 */
describe('getOneKeyrackEnvForAcceptance', () => {
  given('[case1] ACCESS=prep', () => {
    when('[t0] the env is derived', () => {
      then('it returns prep', () => {
        expect(getOneKeyrackEnvForAcceptance({ env: { ACCESS: 'prep' } })).toEqual('prep');
      });
    });
  });

  given('[case2] LOCALLY=true and no ACCESS (an in-process run)', () => {
    when('[t0] the env is derived', () => {
      then('it returns test', () => {
        expect(getOneKeyrackEnvForAcceptance({ env: { LOCALLY: 'true' } })).toEqual('test');
      });
    });
  });

  given('[case3] neither ACCESS nor LOCALLY, outside ci', () => {
    when('[t0] the env is derived', () => {
      const error = getError(() => getOneKeyrackEnvForAcceptance({ env: {} }));

      then('it throws a ConstraintError', () => {
        expect(error).toBeInstanceOf(ConstraintError);
      });

      then('the message names the fix', () => {
        expect(error.message).toContain('set ACCESS=prep|prod');
        expect(error.message).toMatchSnapshot('acceptance access absent message');
      });
    });
  });

  given('[case4] ACCESS names a value outside test|prep|prod', () => {
    when('[t0] the env is derived', () => {
      then('it throws a ConstraintError that names the value and the valid ones', () => {
        const error = getError(() => getOneKeyrackEnvForAcceptance({ env: { ACCESS: 'dev' } }));
        expect(error).toBeInstanceOf(ConstraintError);
        expect(error.message).toMatchSnapshot('acceptance access invalid message');
      });
    });
  });

  given('[case5] a ci runner with no ACCESS', () => {
    when('[t0] the env is derived', () => {
      then('it returns test, as before (ci short-circuits)', () => {
        expect(getOneKeyrackEnvForAcceptance({ env: { CI: 'true' } })).toEqual('test');
      });
    });
  });
});
