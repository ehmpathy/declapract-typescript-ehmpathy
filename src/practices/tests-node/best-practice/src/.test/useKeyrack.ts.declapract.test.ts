import type { execFileSync } from 'node:child_process';

import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { getError, given, then, when } from 'test-fns';

import {
  exportAwsCredentialsFromSsoProfile,
  getAllKeyrackKeyNamesForEnv,
  getAllOwnKeyrackManifestPaths,
  getOneAwsSsoProfileFromEnv,
  getOneKeyrackEnvForAcceptance,
  isAwsAuthDeclared,
  spliceAwsStaticCredsIntoEnv,
  useKeyrack,
} from './useKeyrack';

/**
 * .what = clamps the two user-faced paths of the useKeyrack aws credential export: the FAILURE
 *         path a consumer on a stale/absent sso login actually reads, and the ALL-CLEAR path.
 * .why  = the export runs at jest-setup load (via useKeyrack) in every consumer, so its error is
 *         the first output a surfer on a dead login reads. per `rule.forbid.friction-hazards` the
 *         user-faced error path must be snapped, so a regression of the message (or of the profile
 *         interpolation) reddens.
 * .teeth = the failure case asserts a ConstraintError (exit 2, caller-must-fix), the fix named, and
 *          the real cause preserved on the chain. revert the helper's throw to a bare `Error` and the
 *          `instanceof ConstraintError` assertion reddens (r2.n1). the all-clear case proves only the
 *          `export KEY=VALUE` lines parse, so a garbled line cannot silently seed a wrong cred.
 * .note = the `.declapract.test.ts` suffix is this repo's UNIT-test marker (jest.unit.config's
 *         testMatch is `**\/*.declapract.test.ts`), NOT a claim that a `useKeyrack.declapract.ts`
 *         DECLARATION exists. the subject is the collocated TEMPLATE util (`./useKeyrack.ts`), the
 *         injectable leaves the one-line `useKeyrack` orchestrator composes; declapract's compile
 *         step strips `.declapract.test.ts` (+ `.snap`) before publish, so this file is neither
 *         shipped nor applied to a consumer even though it sits inside `best-practice/`.
 */

// a stub in the shape execFileSync returns (a utf8 string). the cast is the sanctioned
// external-boundary idiom — execFileSync is heavily overloaded, so a test double is cast once here.
const asExec = (fn: () => string): typeof execFileSync =>
  fn as unknown as typeof execFileSync;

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

      then('the user-faced message matches snapshot', () => {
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

      then('the user-faced message matches snapshot', () => {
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
});

/**
 * .what = clamps the shared aws-sdk-v2 auth guard: after a splice, the static creds are in env AND
 *         AWS_PROFILE is removed.
 * .why  = aws-sdk v2 prefers AWS_PROFILE over static creds when both are set, so a splice that LEFT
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
 * .what = clamps the #564 guard: the sso-profile reader throws a ConstraintError that NAMES the
 *         keyrack fix, so a consumer whose `.agent/keyrack.yml` never declares AWS_PROFILE is told
 *         exactly what to add, not blamed on keyrack.source.
 * .why  = the practice cannot ship the consumer's keyrack.yml (gitignored, consumer-local), so the
 *         guard's error IS the fix-forward (`rule.require.errors-name-the-fix`). the guard runs at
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

      then('the user-faced message, context block included, matches snapshot', () => {
        // the first output a consumer on an undeclared manifest reads, so a reword must show in review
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
    {
      description: 'a flow-style record declares an account, as a block one does (it once read as none, so failed open)',
      given: { useYmlText: "variables: { awsAccountId: '123', projectName: x }\n" },
      expect: { output: true },
    },
    {
      description: 'a numeric value declares an account',
      given: { useYmlText: 'variables:\n  awsAccountId: 123456789012\n' },
      expect: { output: true },
    },
  ];

  TEST_CASES.map((thisCase) =>
    test(thisCase.description, () => {
      expect(isAwsAuthDeclared(thisCase.given)).toEqual(thisCase.expect.output);
    }),
  );

  test('an unparseable file refuses by name, rather than read as no account and drop the bar', () => {
    const error = (() => {
      try {
        isAwsAuthDeclared({ useYmlText: 'variables:\n  awsAccountId: [unclosed\n' });
      } catch (thrown) {
        return thrown as Error;
      }
      return null;
    })();
    expect(error?.constructor.name).toEqual('ConstraintError');
    expect(error?.message).toContain('declapract.use.yml has invalid yaml');
    expect(error?.message).toMatchSnapshot('the refusal a consumer reads');
  });
});

/**
 * .what = clamps #611/#612: when the repo declares aws auth, useKeyrack bars the ec2 metadata service
 *         and sources each key the repo declares strict, so an absent own credential fails loud
 *         instead of a silent fall to the box's instance role.
 * .why  = on a dev box with no AWS_PROFILE, the sdk credential chain reached the ec2 instance role, so
 *         a suite passed against resources it never meant to touch.
 * .note = the #611/#612 strict promise covers the repo's own keys, not the merged manifest: strict over
 *         role keys refused boots on keys no test reads. amended on record in
 *         `define.invariant.test-suites-demand-only-own-keys`; [case1][t1] pins the no-own-key scenario.
 * .teeth = drop the `AWS_EC2_METADATA_DISABLED` line and [case1]/[case3] redden; drop the keyed strict
 *          source of an own key and [case1][t0]'s mode assertion reddens; make the bulk source strict
 *          and [case1][t1] reddens; widen the bar past the aws gate and [case2] reddens.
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
    const calls: Array<{ env: string; owner: string; key?: string; mode?: string }> = [];
    return {
      calls,
      keyrack: {
        source: (input: {
          env: string;
          owner: string;
          key?: string;
          mode?: 'strict' | 'lenient';
        }) => {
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
          readText: asReadText({
            [KEYRACK_YML]: 'org: ehmpathy\nenv.all:\n  - AWS_PROFILE\nenv.test: null',
            [USE_YML]: 'awsAccountId: 123',
          }),
          exportCreds: () => ({ AWS_ACCESS_KEY_ID: 'AKIAEXAMPLE' }),
        },
      );

      then('the ec2 metadata service is barred, so the instance role cannot stand in', () => {
        expect(env.AWS_EC2_METADATA_DISABLED).toEqual('true');
      });

      then('the own aws key is sourced strict by name, so an absent key fails loud', () => {
        expect(stub.calls).toEqual([
          { env: 'test', owner: 'ehmpath', mode: 'lenient' },
          { env: 'test', owner: 'ehmpath', key: 'AWS_PROFILE', mode: 'strict' },
        ]);
      });

      then('the sso profile creds are spliced in, and AWS_PROFILE is removed', () => {
        expect(env.AWS_ACCESS_KEY_ID).toEqual('AKIAEXAMPLE');
        expect(env.AWS_PROFILE).toBeUndefined();
      });
    });

    when('[t1] useKeyrack runs with test access, and the manifest declares no own key', () => {
      const stub = genKeyrackStub();
      useKeyrack(
        { env: 'test' },
        {
          env: { AWS_PROFILE: 'my-sso-profile' },
          cwd: '/repo',
          keyrack: stub.keyrack,
          readText: asReadText({ [KEYRACK_YML]: 'org: ehmpathy', [USE_YML]: 'awsAccountId: 123' }),
          exportCreds: () => ({ AWS_ACCESS_KEY_ID: 'AKIAEXAMPLE' }),
        },
      );

      then('only the merged manifest is sourced, lenient: strict gates no key, since none is own', () => {
        expect(stub.calls).toEqual([{ env: 'test', owner: 'ehmpath', mode: 'lenient' }]);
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

  given('[case2.1] a repo with no declapract.use.yml, whose own manifest declares AWS_PROFILE', () => {
    // .teeth = read aws auth from declapract.use.yml alone and the bar drops; this reddens
    when('[t0] useKeyrack runs', () => {
      const env: NodeJS.ProcessEnv = { AWS_PROFILE: 'my-sso-profile' };
      const stub = genKeyrackStub();
      useKeyrack(
        { env: 'test' },
        {
          env,
          cwd: '/repo',
          keyrack: stub.keyrack,
          readText: asReadText({
            [KEYRACK_YML]: 'org: ehmpathy\nenv.all:\n  - AWS_PROFILE\nenv.test: null',
          }),
          exportCreds: () => ({ AWS_ACCESS_KEY_ID: 'AKIAEXAMPLE' }),
        },
      );

      then('the ec2 metadata service is still barred', () => {
        expect(env.AWS_EC2_METADATA_DISABLED).toEqual('true');
      });

      then('the own aws key is sourced strict by name', () => {
        expect(stub.calls).toContainEqual({
          env: 'test',
          owner: 'ehmpath',
          key: 'AWS_PROFILE',
          mode: 'strict',
        });
      });
    });
  });

  given('[case2.2] a repo with no aws account, whose repo=.this extend alone declares AWS_PROFILE', () => {
    // .teeth = read AWS_PROFILE from the root manifest alone and the bar drops; this reddens
    when('[t0] useKeyrack runs lenient by default', () => {
      const env: NodeJS.ProcessEnv = { AWS_PROFILE: 'my-sso-profile' };
      const stub = genKeyrackStub();
      useKeyrack(
        { env: 'test' },
        {
          env,
          cwd: '/repo',
          keyrack: stub.keyrack,
          readText: asReadText({
            [KEYRACK_YML]: 'org: ehmpathy\nextends:\n  - .agent/repo=.this/role=test/keyrack.yml\nenv.test: null',
            '/repo/.agent/repo=.this/role=test/keyrack.yml': 'env.test:\n  - AWS_PROFILE',
            [USE_YML]: 'useCase: npm-package',
          }),
          exportCreds: () => ({ AWS_ACCESS_KEY_ID: 'AKIAEXAMPLE' }),
        },
      );

      then('the ec2 metadata service is barred', () => {
        expect(env.AWS_EC2_METADATA_DISABLED).toEqual('true');
      });

      then('the own aws key is sourced strict by name', () => {
        expect(stub.calls).toContainEqual({
          env: 'test',
          owner: 'ehmpath',
          key: 'AWS_PROFILE',
          mode: 'strict',
        });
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

    when('[t2] useKeyrack runs a second time on the same env, with an own key declared', () => {
      const env: NodeJS.ProcessEnv = { AWS_ACCESS_KEY_ID: 'AKIASHELL' };
      const stub = genKeyrackStub();
      const context = {
        env,
        cwd: '/repo',
        keyrack: stub.keyrack,
        // an own key, so the strict keyed source runs on each call
        readText: asReadText({
          [KEYRACK_YML]: 'org: ehmpathy\nenv.all:\n  - AWS_PROFILE\nenv.test: null',
          [USE_YML]: 'awsAccountId: 123',
        }),
      };
      useKeyrack({ env: 'test' }, context);
      const after1 = { ...env };
      const callsAfter1 = [...stub.calls];
      useKeyrack({ env: 'test' }, context);

      then('the second run changes zero keys (idempotent)', () => {
        expect(env).toEqual(after1);
      });

      then('the second run makes the same source calls as the first, the keyed strict one too', () => {
        expect(stub.calls).toEqual([...callsAfter1, ...callsAfter1]);
        expect(callsAfter1).toContainEqual({ env: 'test', owner: 'ehmpath', key: 'AWS_PROFILE', mode: 'strict' });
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

  /**
   * .what = clamps the incident: a strict boot demands only the keys the repo itself declares.
   * .why  = a strict bulk source refused the run on OPENROUTER_API_KEY, a key only a role manifest
   *         (via `extends`) listed, so suites halted before test 1 on a key no test reads.
   * .teeth = restore `keyrackSdk.source({ env, owner, mode })` and [t0] reddens: the strict call has
   *          no `key`, so the whole merged manifest (role keys included) is gated.
   */
  given('[case6] an aws repo whose role extends list a key the repo never declares', () => {
    const manifestRoot = [
      'org: ahbode',
      'extends:',
      '  - .agent/repo=bhrain/role=reviewer/keyrack.yml',
      '  - .agent/repo=ehmpathy/role=mechanic/keyrack.yml',
      'env.all:',
      '  - key: AWS_PROFILE',
      '    is-optional-if-has: AWS_ACCESS_KEY_ID',
      'env.prod: null',
      'env.prep: null',
      'env.test: null',
    ].join('\n');

    when('[t0] useKeyrack runs strict with test access', () => {
      const env: NodeJS.ProcessEnv = { AWS_ACCESS_KEY_ID: 'AKIASHELL' };
      const stub = genKeyrackStub();
      useKeyrack(
        { env: 'test', mode: 'strict' },
        {
          env,
          cwd: '/repo',
          keyrack: stub.keyrack,
          readText: asReadText({
            [KEYRACK_YML]: manifestRoot,
            [USE_YML]: 'awsAccountId: 123',
            // the role manifest lists the unread key; useKeyrack must never read it as own
            '/repo/.agent/repo=ehmpathy/role=mechanic/keyrack.yml':
              'org: ehmpathy\nenv.test:\n  - OPENROUTER_API_KEY',
          }),
        },
      );

      then('the merged manifest is sourced lenient, so a role key never refuses', () => {
        expect(stub.calls[0]).toEqual({ env: 'test', owner: 'ehmpath', mode: 'lenient' });
      });

      then('only the own key is sourced strict, by name', () => {
        expect(stub.calls.slice(1)).toEqual([
          { env: 'test', owner: 'ehmpath', key: 'AWS_PROFILE', mode: 'strict' },
        ]);
      });

      then('no strict source runs without a key (no gate over the merged manifest)', () => {
        expect(stub.calls.filter((call) => call.mode === 'strict' && !call.key)).toEqual([]);
      });
    });
  });

  /**
   * .what = clamps F3: a manifest the repo extends from its own `.agent/repo=.this/` tree is own.
   * .why  = rhachet declares the brain keys its own tests read in `.agent/repo=.this/role=test/`
   *         and extends it; an origin rule that treated every extend as a role would make them lenient.
   * .teeth = drop the `repo=.this` extend read and [t0]'s keyed list loses the three brain keys.
   */
  given('[case7] a repo that declares its test keys in a repo=.this extend', () => {
    when('[t0] useKeyrack runs strict with test access', () => {
      const stub = genKeyrackStub();
      useKeyrack(
        { env: 'test', mode: 'strict' },
        {
          env: {},
          cwd: '/repo',
          keyrack: stub.keyrack,
          readText: asReadText({
            [KEYRACK_YML]: [
              'org: ehmpathy',
              'extends:',
              '  - .agent/repo=.this/role=test/keyrack.yml',
              '  - .agent/repo=ehmpathy/role=mechanic/keyrack.yml',
              'env.prod: null',
              'env.test: null',
            ].join('\n'),
            [USE_YML]: 'useCase: npm-package',
            '/repo/.agent/repo=.this/role=test/keyrack.yml':
              'org: ehmpathy\nenv.test:\n  - OPENAI_API_KEY\n  - XAI_API_KEY\n  - ANTHROPIC_API_KEY\nenv.all: []',
            // the role manifest also lists XAI_API_KEY: an own key a role shares stays strict
            '/repo/.agent/repo=ehmpathy/role=mechanic/keyrack.yml':
              'org: ehmpathy\nenv.test:\n  - OPENROUTER_API_KEY\n  - XAI_API_KEY',
          }),
        },
      );

      then('each repo=.this key is sourced strict by name, a role-shared one too; the role-only key is not', () => {
        expect(stub.calls).toEqual([
          { env: 'test', owner: 'ehmpath', mode: 'lenient' },
          { env: 'test', owner: 'ehmpath', key: 'OPENAI_API_KEY', mode: 'strict' },
          { env: 'test', owner: 'ehmpath', key: 'XAI_API_KEY', mode: 'strict' },
          { env: 'test', owner: 'ehmpath', key: 'ANTHROPIC_API_KEY', mode: 'strict' },
        ]);
      });
    });
  });

  given('[case8] a lenient boot (integration, no aws auth) over a repo with own keys', () => {
    when('[t0] useKeyrack runs in its default mode', () => {
      const stub = genKeyrackStub();
      useKeyrack(
        { env: 'test' },
        {
          env: {},
          cwd: '/repo',
          keyrack: stub.keyrack,
          readText: asReadText({
            [KEYRACK_YML]: 'org: ehmpathy\nenv.test:\n  - STRIPE_API_KEY',
            [USE_YML]: 'useCase: npm-package',
          }),
        },
      );

      then('only the lenient bulk source runs; no own key is gated (unchanged)', () => {
        expect(stub.calls).toEqual([{ env: 'test', owner: 'ehmpath', mode: 'lenient' }]);
      });
    });
  });

  given('[case9] a repo that declares no keyrack manifest', () => {
    when('[t0] useKeyrack runs strict, and declapract.use.yml declares an aws account', () => {
      // .teeth = return on the absent manifest before the aws read and the bar drops; this reddens
      const env: NodeJS.ProcessEnv = {};
      const stub = genKeyrackStub();
      useKeyrack(
        { env: 'test', mode: 'strict' },
        {
          env,
          cwd: '/repo',
          keyrack: stub.keyrack,
          readText: asReadText({ [USE_YML]: 'awsAccountId: 123' }),
        },
      );

      then('keyrack is skipped, and the metadata bar is still set', () => {
        expect(stub.calls).toEqual([]);
        expect(env.AWS_EC2_METADATA_DISABLED).toEqual('true');
      });
    });

    when('[t1] useKeyrack runs, and declapract.use.yml declares no aws account', () => {
      const env: NodeJS.ProcessEnv = {};
      const stub = genKeyrackStub();
      useKeyrack(
        { env: 'test' },
        {
          env,
          cwd: '/repo',
          keyrack: stub.keyrack,
          readText: asReadText({ [USE_YML]: 'useCase: npm-package' }),
        },
      );

      then('keyrack and the metadata bar are both skipped', () => {
        expect(stub.calls).toEqual([]);
        expect(env.AWS_EC2_METADATA_DISABLED).toBeUndefined();
      });
    });
  });

  /**
   * .what = clamps the own-extend walk: it follows `repo=.this` extends as deep as keyrack does, and
   *         refuses a cycle as keyrack does, and sources a key two branches share once.
   * .teeth = read only the root's own extends (one level) and [t0] loses NESTED_KEY; drop the
   *          `pathsAbove` check and [t1] never returns (the cycle recurses without end).
   */
  given('[case10] a repo=.this manifest that extends another, which extends one more', () => {
    const manifests = {
      [KEYRACK_YML]: 'org: ehmpathy\nextends:\n  - .agent/repo=.this/role=a/keyrack.yml\nenv.test: null',
      [USE_YML]: 'useCase: npm-package',
      '/repo/.agent/repo=.this/role=a/keyrack.yml':
        'org: ehmpathy\nextends:\n  - .agent/repo=.this/role=b/keyrack.yml\nenv.test:\n  - OUTER_KEY',
    };

    when('[t0] useKeyrack runs strict with test access, and the chain ends', () => {
      const stub = genKeyrackStub();
      useKeyrack(
        { env: 'test', mode: 'strict' },
        {
          env: {},
          cwd: '/repo',
          keyrack: stub.keyrack,
          readText: asReadText({
            ...manifests,
            '/repo/.agent/repo=.this/role=b/keyrack.yml': 'org: ehmpathy\nenv.test:\n  - NESTED_KEY',
          }),
        },
      );

      then('the nested own key is sourced strict, and each own key once', () => {
        expect(stub.calls).toEqual([
          { env: 'test', owner: 'ehmpath', mode: 'lenient' },
          { env: 'test', owner: 'ehmpath', key: 'OUTER_KEY', mode: 'strict' },
          { env: 'test', owner: 'ehmpath', key: 'NESTED_KEY', mode: 'strict' },
        ]);
      });
    });

    when('[t1] useKeyrack runs strict with test access, and the last extends the first back', () => {
      const error = getError(() =>
        useKeyrack(
          { env: 'test', mode: 'strict' },
          {
            env: {},
            cwd: '/repo',
            keyrack: genKeyrackStub().keyrack,
            readText: asReadText({
              ...manifests,
              '/repo/.agent/repo=.this/role=b/keyrack.yml':
                'org: ehmpathy\nextends:\n  - .agent/repo=.this/role=a/keyrack.yml\nenv.test:\n  - NESTED_KEY',
            }),
          },
        ),
      );

      then('it refuses with a ConstraintError that names the file whose extend leads back', () => {
        expect(error).toBeInstanceOf(ConstraintError);
        expect(error.message).toContain(
          'circular extends in keyrack manifest: .agent/repo=.this/role=b/keyrack.yml extends .agent/repo=.this/role=a/keyrack.yml',
        );
      });

      then('the refusal a human reads matches snapshot', () => {
        expect(error.message).toContain('drop that extend from .agent/repo=.this/role=b/keyrack.yml');
        expect(error.message).toMatchSnapshot();
      });
    });
  });

  given('[case11] a repo that extends a repo=.this manifest absent from disk', () => {
    when('[t1] useKeyrack runs lenient, with no aws account in declapract.use.yml', () => {
      // .teeth = read the root manifest alone for AWS_PROFILE and this boot proceeds blind to the
      //          absent extend, which may be the one that declares it; the bar would fail open
      const error = getError(() =>
        useKeyrack(
          { env: 'test' },
          {
            env: {},
            cwd: '/repo',
            keyrack: genKeyrackStub().keyrack,
            readText: asReadText({
              [KEYRACK_YML]: 'org: ehmpathy\nextends:\n  - .agent/repo=.this/role=test/keyrack.yml\nenv.test: null',
              [USE_YML]: 'useCase: npm-package',
            }),
          },
        ),
      );

      then('it refuses by name too: an unread own manifest may declare the aws profile', () => {
        expect(error).toBeInstanceOf(ConstraintError);
        expect(error.message).toContain(
          'extended keyrack manifest not found: .agent/repo=.this/role=test/keyrack.yml',
        );
      });
    });

    when('[t0] useKeyrack runs strict with test access', () => {
      const error = getError(() =>
        useKeyrack(
          { env: 'test', mode: 'strict' },
          {
            env: {},
            cwd: '/repo',
            keyrack: genKeyrackStub().keyrack,
            readText: asReadText({
              [KEYRACK_YML]: 'org: ehmpathy\nextends:\n  - .agent/repo=.this/role=test/keyrack.yml\nenv.test: null',
              [USE_YML]: 'useCase: npm-package',
            }),
          },
        ),
      );

      then('it refuses with a ConstraintError that names the absent path', () => {
        expect(error).toBeInstanceOf(ConstraintError);
        expect(error.message).toContain(
          'extended keyrack manifest not found: .agent/repo=.this/role=test/keyrack.yml',
        );
      });

      then('the refusal a human reads matches snapshot', () => {
        expect(error.message).toContain('create it, or drop it from extends');
        expect(error.message).toMatchSnapshot();
      });
    });
  });

  given('[case12] two repo=.this manifests that both extend a third', () => {
    when('[t0] useKeyrack runs strict with test access', () => {
      const stub = genKeyrackStub();
      useKeyrack(
        { env: 'test', mode: 'strict' },
        {
          env: {},
          cwd: '/repo',
          keyrack: stub.keyrack,
          readText: asReadText({
            [KEYRACK_YML]: [
              'org: ehmpathy',
              'extends:',
              '  - .agent/repo=.this/role=a/keyrack.yml',
              '  - .agent/repo=.this/role=b/keyrack.yml',
              'env.test: null',
            ].join('\n'),
            [USE_YML]: 'useCase: npm-package',
            '/repo/.agent/repo=.this/role=a/keyrack.yml':
              'org: ehmpathy\nextends:\n  - .agent/repo=.this/role=c/keyrack.yml\nenv.test: null',
            '/repo/.agent/repo=.this/role=b/keyrack.yml':
              'org: ehmpathy\nextends:\n  - .agent/repo=.this/role=c/keyrack.yml\nenv.test: null',
            '/repo/.agent/repo=.this/role=c/keyrack.yml': 'org: ehmpathy\nenv.test:\n  - SHARED_KEY',
          }),
        },
      );

      then('the shared key is sourced strict once', () => {
        expect(stub.calls).toEqual([
          { env: 'test', owner: 'ehmpath', mode: 'lenient' },
          { env: 'test', owner: 'ehmpath', key: 'SHARED_KEY', mode: 'strict' },
        ]);
      });
    });
  });
});

/**
 * .what = clamps which extends count as the repo's own: only those under `.agent/repo=.this/`.
 * .teeth = drop the prefix filter and the other-package case reddens (a role manifest read as own);
 *          drop the canonical posix cast and the `./`-led and step-out cases redden.
 */
describe('getAllOwnKeyrackManifestPaths', () => {
  const asManifest = (text: string) => ({ path: '.agent/keyrack.yml', text });

  const TEST_CASES: Array<{
    description: string;
    given: { text: string };
    expect: { output: string[] };
  }> = [
    {
      description: 'a repo=.this extend is own; other-package role extends are not',
      given: {
        text: [
          'org: ehmpathy',
          'extends:',
          '  - .agent/repo=.this/role=test/keyrack.yml',
          '  - .agent/repo=bhrain/role=reviewer/keyrack.yml',
          '  - .agent/repo=ehmpathy/role=mechanic/keyrack.yml',
        ].join('\n'),
      },
      expect: { output: ['.agent/repo=.this/role=test/keyrack.yml'] },
    },
    {
      description: 'a manifest with no extends has no own extend',
      given: { text: 'org: ehmpathy\nenv.test:\n  - AWS_PROFILE' },
      expect: { output: [] },
    },
    {
      description: 'a `./`-led repo=.this extend is own, in its canonical form',
      given: { text: 'org: ehmpathy\nextends:\n  - ./.agent/repo=.this/role=test/keyrack.yml' },
      expect: { output: ['.agent/repo=.this/role=test/keyrack.yml'] },
    },
    {
      description: 'an extend that steps out of repo=.this to another package is not own',
      given: {
        text: 'org: ehmpathy\nextends:\n  - .agent/repo=.this/../repo=bhrain/role=reviewer/keyrack.yml',
      },
      expect: { output: [] },
    },
  ];

  TEST_CASES.map((thisCase) =>
    test(thisCase.description, () => {
      expect(getAllOwnKeyrackManifestPaths({ manifest: asManifest(thisCase.given.text) })).toEqual(
        thisCase.expect.output,
      );
    }),
  );

  /**
   * .what = clamps the refusals: each manifest shape keyrack's own load refuses, refuses here too,
   *         named with its file.
   * .teeth = restore a silent `{}` / `[]` fallback and each case reddens (no throw).
   */
  const REFUSAL_CASES: Array<{ description: string; given: { text: string }; expect: { message: string } }> = [
    {
      description: 'invalid yaml refuses, named',
      given: { text: 'org: ehmpathy\nextends: [unclosed' },
      expect: { message: 'keyrack manifest has invalid yaml: .agent/keyrack.yml' },
    },
    {
      description: 'an empty manifest refuses: its root is no record',
      given: { text: '' },
      expect: { message: 'keyrack manifest root must be a record: .agent/keyrack.yml' },
    },
    {
      description: 'a list root refuses: its root is no record',
      given: { text: '- .agent/repo=.this/role=test/keyrack.yml' },
      expect: { message: 'keyrack manifest root must be a record: .agent/keyrack.yml' },
    },
    {
      description: 'a scalar extends refuses: extends must be a list of paths',
      given: { text: 'org: ehmpathy\nextends: .agent/repo=.this/role=test/keyrack.yml' },
      expect: { message: 'keyrack manifest extends must be a list of paths: .agent/keyrack.yml' },
    },
  ];

  REFUSAL_CASES.map((thisCase) =>
    test(thisCase.description, () => {
      const error = getError(() =>
        getAllOwnKeyrackManifestPaths({ manifest: asManifest(thisCase.given.text) }),
      );
      expect(error).toBeInstanceOf(ConstraintError);
      expect(error.message).toContain(thisCase.expect.message);
      expect(error.message).toMatchSnapshot();
    }),
  );
});

/**
 * .what = clamps the own-key list: `env.all` + `env.<env>`, every entry shape keyrack reads, deduped.
 * .teeth = drop `env.all` and the env.all case reddens; drop the dedupe and the overlap case reddens;
 *          read only `key:` records and the legacy and widened cases redden (an own key left lenient).
 */
describe('getAllKeyrackKeyNamesForEnv', () => {
  // each manifest text, named by its position, as the gate names each file it reads
  const asManifests = (texts: string[]) =>
    Array.from(texts, (text, index) => ({ path: `manifest-${index}.yml`, text }));

  const TEST_CASES: Array<{
    description: string;
    given: { texts: string[]; env: string };
    expect: { output: string[] };
  }> = [
    {
      description: 'env.all keys apply to the env, then env.<env> keys',
      given: {
        texts: ['org: ahbode\nenv.all:\n  - AWS_PROFILE\nenv.test:\n  - USAGE_EVENTS_INGEST_TOKEN'],
        env: 'test',
      },
      expect: { output: ['AWS_PROFILE', 'USAGE_EVENTS_INGEST_TOKEN'] },
    },
    {
      description: 'a `key:` entry (is-optional-if-has) reads by its key',
      given: {
        texts: [
          'org: ahbode\nenv.all:\n  - key: AWS_PROFILE\n    is-optional-if-has: AWS_ACCESS_KEY_ID\nenv.test: null',
        ],
        env: 'test',
      },
      expect: { output: ['AWS_PROFILE'] },
    },
    {
      description: 'a legacy `KEY: <grade>` entry reads by its field name',
      given: { texts: ['org: ahbode\nenv.test:\n  - STRIPE_API_KEY: encrypted'], env: 'test' },
      expect: { output: ['STRIPE_API_KEY'] },
    },
    {
      description: 'a widened `KEY: { reaches }` entry reads by its field name',
      given: {
        texts: ['org: ahbode\nenv.test:\n  - GITHUB_TOKEN:\n      reaches:\n        - beav@ehmpathy.com'],
        env: 'test',
      },
      expect: { output: ['GITHUB_TOKEN'] },
    },
    {
      description: 'another env section is not read',
      given: {
        texts: ['org: ahbode\nenv.prep:\n  - OPENROUTER_API_KEY\nenv.test: null'],
        env: 'test',
      },
      expect: { output: [] },
    },
    {
      description: 'a key in env.all and env.<env>, and in two manifests, is listed once',
      given: {
        texts: [
          'org: ahbode\nenv.all:\n  - AWS_PROFILE\nenv.test:\n  - AWS_PROFILE',
          'org: ahbode\nenv.test:\n  - AWS_PROFILE',
        ],
        env: 'test',
      },
      expect: { output: ['AWS_PROFILE'] },
    },
    {
      description: 'null and absent sections declare no key',
      given: { texts: ['org: ahbode\nenv.prod: null\nenv.test: null'], env: 'test' },
      expect: { output: [] },
    },
    {
      description: 'a section that is no list declares no key, as keyrack reads it',
      given: { texts: ['org: ahbode\nenv.prod: null\nenv.test:\n  AWS_PROFILE: encrypted'], env: 'test' },
      expect: { output: [] },
    },
  ];

  TEST_CASES.map((thisCase) =>
    test(thisCase.description, () => {
      expect(
        getAllKeyrackKeyNamesForEnv({ manifests: asManifests(thisCase.given.texts), env: thisCase.given.env }),
      ).toEqual(thisCase.expect.output);
    }),
  );

  /**
   * .what = clamps the entry refusals: an entry keyrack's own parse refuses, refuses here too, named.
   * .teeth = restore a silent skip and each case reddens (no throw, the bad entry dropped).
   */
  const REFUSAL_CASES: Array<{ description: string; given: { text: string }; expect: { message: string } }> = [
    {
      description: 'an entry that is no name and no record refuses',
      given: { text: 'org: ahbode\nenv.test:\n  - 42' },
      expect: { message: 'invalid key entry in keyrack manifest: manifest-0.yml' },
    },
    {
      description: 'an empty record entry refuses',
      given: { text: 'org: ahbode\nenv.test:\n  - {}' },
      expect: { message: 'empty key entry in keyrack manifest: manifest-0.yml' },
    },
  ];

  REFUSAL_CASES.map((thisCase) =>
    test(thisCase.description, () => {
      const error = getError(() =>
        getAllKeyrackKeyNamesForEnv({ manifests: asManifests([thisCase.given.text]), env: 'test' }),
      );
      expect(error).toBeInstanceOf(ConstraintError);
      expect(error.message).toContain(thisCase.expect.message);
      expect(error.message).toMatchSnapshot();
    }),
  );
});

/**
 * .what = clamps #651: a cloud acceptance run names the access it targets, or stops at once.
 * .why  = the silent `ACCESS ?? 'test'` fallback sourced the test keyrack over a prep target, and the
 *         run hung rather than failed.
 * .teeth = restore the silent fallback and [case3] reddens (no throw).
 */
describe('getOneKeyrackEnvForAcceptance', () => {
  given('[case1] ACCESS=prep', () => {
    then('it returns prep', () => {
      expect(getOneKeyrackEnvForAcceptance({ env: { ACCESS: 'prep' } })).toEqual('prep');
    });
  });

  given('[case2] LOCALLY=true and no ACCESS (an in-process run)', () => {
    then('it returns test', () => {
      expect(getOneKeyrackEnvForAcceptance({ env: { LOCALLY: 'true' } })).toEqual('test');
    });
  });

  given('[case3] neither ACCESS nor LOCALLY, outside ci', () => {
    const error = getError(() => getOneKeyrackEnvForAcceptance({ env: {} }));

    then('it throws a ConstraintError', () => {
      expect(error).toBeInstanceOf(ConstraintError);
    });

    then('the message names the fix', () => {
      expect(error.message).toContain('set ACCESS=prep|prod');
      expect(error.message).toMatchSnapshot('acceptance access absent message');
    });
  });

  given('[case4] ACCESS holds a value outside test|prep|prod', () => {
    then('it throws a ConstraintError that names the value and the valid ones', () => {
      const error = getError(() => getOneKeyrackEnvForAcceptance({ env: { ACCESS: 'dev' } }));
      expect(error).toBeInstanceOf(ConstraintError);
      expect(error.message).toMatchSnapshot('acceptance access invalid message');
    });
  });

  given('[case5] a ci runner with no ACCESS', () => {
    then('it returns test, as before (ci short-circuits)', () => {
      expect(getOneKeyrackEnvForAcceptance({ env: { CI: 'true' } })).toEqual('test');
    });
  });
});
