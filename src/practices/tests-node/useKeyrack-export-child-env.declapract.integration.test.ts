import { spawnSync } from 'node:child_process';
import { chmodSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { ConstraintError } from 'helpful-errors';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { exportAwsCredentialsFromSsoProfile } from './best-practice/src/infra/useKeyrack.prep';

/**
 * .what = clamps #916 [i2] against a real child process: the export's child never sees the ec2
 *         metadata bar, whatever bar the parent env carries. it also clamps that a real non-zero
 *         exit reaches the caller as the sso-login ConstraintError.
 * .why  = the unit clamp reads the `env` option a stub receives. that proves what the export passes,
 *         never that a real child sees it. a fake `aws` that fails exactly when the bar is in its env
 *         makes the real `execFileSync` the judge, as an imds profile on an ehmpath host would.
 * .teeth = pass the caller's env as is, with no strip, and [case1][t1] reddens by name: the fake exits
 *          non-zero and the export throws.
 * .note = [case1] and [case2] are hermetic: each fake is a `#!/bin/sh` executable the test writes into its
 *         own temp dir, and the child env is built whole, so no host `aws` or dotfile decides the result.
 *         [case3] is the one deliberate real-aws case: it runs the host's `aws` from PATH, with
 *         `HOME` and the config files pointed into a temp dir. it needs the aws cli on PATH and reddens
 *         on a host that lacks it, which a gate must not skip (the real lack-of-creds failure case).
 *         this file sits outside `best-practice/`, so it is never shipped to a consumer.
 */
describe('exportAwsCredentialsFromSsoProfile, against a real child process', () => {
  const genFakeAws = (input: { body: string[] }): string => {
    const dir = genTempDir({ slug: 'useKeyrack-export-child-env' });
    const path = join(dir, 'aws');
    writeFileSync(path, ['#!/bin/sh', ...input.body, ''].join('\n'));
    chmodSync(path, 0o755);
    return dir;
  };

  given('[case1] a fake aws cli that fails when the metadata bar is in its env', () => {
    const dirFake = genFakeAws({
      body: [
        '# fail as the real cli does for an imds profile, when the bar is set',
        'if [ "${AWS_EC2_METADATA_DISABLED:-}" = "true" ]; then',
        '  echo "No credentials found in credential_source referenced in profile" >&2',
        '  exit 255',
        'fi',
        'echo "export AWS_ACCESS_KEY_ID=AKIAFAKE"',
      ],
    });

    when('[t0] the control: the fake runs directly with the bar set', () => {
      const result = useThen('the fake runs', () =>
        spawnSync(join(dirFake, 'aws'), [], {
          env: { AWS_EC2_METADATA_DISABLED: 'true' },
        }),
      );

      then('it fails, so a pass below is not vacuous', () => {
        expect(result.status).toEqual(255);
      });
    });

    when('[t1] the export runs with a parent env that carries the bar', () => {
      const creds = useThen('the export runs', () =>
        exportAwsCredentialsFromSsoProfile(
          { profile: 'my-sso-profile' },
          { env: { PATH: dirFake, AWS_EC2_METADATA_DISABLED: 'true' } },
        ),
      );

      then('the creds come back from the real child', () => {
        expect(creds).toEqual({ AWS_ACCESS_KEY_ID: 'AKIAFAKE' });
      });
    });
  });

  given('[case2] a fake aws cli that always exits non-zero, as a stale sso login does', () => {
    const dirFake = genFakeAws({
      body: ['echo "the sso session has expired" >&2', 'exit 255'],
    });

    when('[t0] the export runs', () => {
      then('the real exit reaches the caller as the sso-login ConstraintError', () => {
        const error = getError(() =>
          exportAwsCredentialsFromSsoProfile(
            { profile: 'my-sso-profile' },
            { env: { PATH: dirFake } },
          ),
        );
        expect(error).toBeInstanceOf(ConstraintError);
        expect((error as Error).message).toContain(
          'aws sso login --profile my-sso-profile',
        );
      });
    });
  });

  given('[case3] the real aws cli, on a profile its config does not declare', () => {
    const dirHome = genTempDir({ slug: 'useKeyrack-export-real-aws' });
    const fileConfig = join(dirHome, 'config');
    writeFileSync(fileConfig, '');

    when('[t0] the export runs', () => {
      then('the real cli exit reaches the caller as the sso-login ConstraintError', () => {
        const error = getError(() =>
          exportAwsCredentialsFromSsoProfile(
            { profile: 'no-such-profile' },
            {
              env: {
                PATH: process.env.PATH,
                HOME: dirHome,
                AWS_CONFIG_FILE: fileConfig,
                AWS_SHARED_CREDENTIALS_FILE: join(dirHome, 'credentials'),
              },
            },
          ),
        );
        expect(error).toBeInstanceOf(ConstraintError);
        expect((error as Error).message).toContain(
          'aws sso login --profile no-such-profile',
        );
      });
    });
  });
});
