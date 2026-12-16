import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { keyrack } from 'rhachet/keyrack';
import { parse as parseYaml, YAMLError } from 'yaml';

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';

/**
 * .what = classify an execFileSync fault: the child exited non-zero, the child stalled past its
 *         timeout, or a fault of another kind (a spawn fault such as ENOENT, or a kill by a signal)
 * .why  = only a non-zero exit of `aws configure export-credentials` means a stale or absent sso
 *         login, a fix the caller makes. a stall is a slow host (parallel suites starve the spawn) or network,
 *         never a dead login; a spawn fault or a kill is its own cause. each reads as what it is
 * .note = execFileSync sets `code: 'ETIMEDOUT'` on a timeout kill, and a numeric `status` on a
 *         plain non-zero exit; a bare `signal` (an oom kill, a ctrl-c) is no timeout, so it reads
 *         as other. an `in` narrow reads each, never a cast
 */
const asExecFaultKind = (input: {
  error: unknown;
}): 'exit' | 'stall' | 'other' => {
  if (typeof input.error !== 'object' || input.error === null) return 'other';
  if ('code' in input.error && input.error.code === 'ETIMEDOUT') return 'stall';
  if (
    'status' in input.error &&
    typeof input.error.status === 'number' &&
    input.error.status !== 0
  )
    return 'exit';
  return 'other';
};

/**
 * .what = parse the `export KEY=VALUE` lines of `aws ... export-credentials --format env` into a
 *         `{ KEY: VALUE }` record.
 * .why  = names the line-parse as one pure transform, so `exportAwsCredentialsFromSsoProfile` reads
 *         what-not-how rather than an inline positional `match[1]!`/`match[2]!` decode a reader must
 *         simulate. pure + boundary-free, so it is testable without the exec stub.
 */
const asCredentialsRecordFromExportLines = (input: {
  output: string;
}): Record<string, string> =>
  Object.fromEntries(
    input.output
      .split('\n')
      .map((line) => line.match(/^export\s+(\w+)=(.*)$/))
      .filter((match): match is RegExpMatchArray => match !== null)
      .map(([, key, value]) => [key!, value!] as const),
  );

// the one env key that bars the ec2 metadata service; the strip and the set both read it, so they cannot drift
const AWS_EC2_METADATA_BAR_KEY = 'AWS_EC2_METADATA_DISABLED';

/**
 * .what = copy an env without the ec2 metadata bar.
 * .why  = the export child must reach the metadata service, since a keyrack profile on an ehmpath host
 *         reads its creds from it (`credential_source = Ec2InstanceMetadata`). a bar the parent env
 *         already carries would fail the export, and the failure reads as a stale login.
 */
const asEnvWithoutEc2MetadataBar = (input: {
  env: NodeJS.ProcessEnv;
}): NodeJS.ProcessEnv => {
  const envChild = { ...input.env };
  delete envChild[AWS_EC2_METADATA_BAR_KEY];
  return envChild;
};

// an sso refresh is network-bound (identity-provider round-trip); a slow-but-valid refresh must not
// read as a dead login. bound it generously, and name the budget so it is not a silent magic number.
const SSO_EXPORT_TIMEOUT_MS = 30000;

/**
 * .what = export the aws credentials of an sso profile into a `{ KEY: VALUE }` record, via
 *         `aws configure export-credentials --format env`.
 * .why  = static creds in env pin every aws caller in the suite (sdk-aws-lambda's v3 LambdaClient,
 *         and any v2 client a consumer still holds) to the keyrack profile's access, whether or not
 *         the sdk can derive sso from a profile. this is the pure, injectable core of that export. it is a pure fn with the `exec` boundary injected,
 *         so the failure path and the all-clear path are both clamped + snapped.
 * .note = a failed export is caller-must-fix (a stale/absent sso login), so it throws a
 *         `ConstraintError` (exit 2) that names the fix and preserves the real cause on the chain —
 *         a consumer can machine-distinguish "not logged in" from a malfunction a retry would fix
 *         (a caller-must-fix ConstraintError, exit 2, over a server malfunction). the profile is passed as an
 *         argv element, never interpolated into a shell string, so a profile with shell
 *         metacharacters cannot be interpreted (no injection).
 * .note = the child gets its own env, the caller's env without `AWS_EC2_METADATA_DISABLED`, so the
 *         export reaches the metadata service whatever bar the parent env carries. this makes the
 *         env the child reads an explicit input, never a hidden inherit of `process.env`.
 */
export const exportAwsCredentialsFromSsoProfile = (
  input: { profile: string },
  context: { exec?: typeof execFileSync; env?: NodeJS.ProcessEnv } = {},
): Record<string, string> => {
  const exec = context.exec ?? execFileSync;
  const envChild = asEnvWithoutEc2MetadataBar({
    env: context.env ?? process.env,
  });

  // shell out to the aws cli for the profile's static creds; a failure here is caller-must-fix.
  // an iife keeps the result a const (no `let` reassignment across the try) per immutable-vars.
  const credOutput = ((): string => {
    try {
      // note = `as string` at an external boundary (node child_process types). with
      //        `encoding: 'utf8'` execFileSync returns a string, but its overloads widen
      //        to `string | Buffer` when the options object is passed as a variable rather
      //        than an inline literal. correct type = `string`. removal path = pass the
      //        options as an inline literal, or when @types/node narrows the dynamic-options
      //        overload to honor a string `encoding` value.
      return exec(
        'aws',
        [
          'configure',
          'export-credentials',
          '--profile',
          input.profile,
          '--format',
          'env',
        ],
        { encoding: 'utf8', timeout: SSO_EXPORT_TIMEOUT_MS, env: envChild },
      ) as string;
    } catch (error) {
      // a catch binds `unknown` under strictest, and `cause` is typed `Error`; narrow, never
      // cast, so a non-Error throw is re-homed into an Error rather than dropped
      const cause = error instanceof Error ? error : new Error(String(error));
      const faultKind = asExecFaultKind({ error });

      // a non-zero exit: the sso login is stale or absent, a fix the caller makes
      if (faultKind === 'exit')
        throw new ConstraintError(
          `failed to export aws credentials from sso profile '${input.profile}'. run: aws sso login --profile ${input.profile}`,
          { cause, profile: input.profile },
        );

      // a stall: the spawn outlived its budget, which a busy host causes, never a dead login
      if (faultKind === 'stall')
        throw new MalfunctionError(
          [
            `the aws credential export for sso profile '${input.profile}' stalled past ${SSO_EXPORT_TIMEOUT_MS / 1000}s and was killed`,
            '   ├─ why: a slow host or a slow network to aws (vpn, dns), not a stale login',
            `   └─ fix: check the network (vpn up, \`aws sts get-caller-identity --profile ${input.profile}\` answers), then rerun`,
            '      └─ if another heavy job loads this host, rerun once it quiets',
          ].join('\n'),
          { cause, profile: input.profile, timeoutMs: SSO_EXPORT_TIMEOUT_MS },
        );

      // any other fault (no aws cli, a permission fault) is its own cause; rethrow it as is
      throw error;
    }
  })();

  // parse the `export KEY=VALUE` lines into a record the caller can splice into process.env
  return asCredentialsRecordFromExportLines({ output: credOutput });
};

/**
 * .what = remove both aws profile keys from `env`, so the sdk prefers the static creds.
 * .why  = both aws sdks prefer a profile over static creds when both are set. AWS_DEFAULT_PROFILE is
 *         the v2 sdk's fallback name for AWS_PROFILE. the splice and the shell-creds path both owe
 *         this removal, so it has one home.
 */
const clearAwsProfileKeysFromEnv = (context: {
  env: NodeJS.ProcessEnv;
}): void => {
  delete context.env.AWS_PROFILE;
  delete context.env.AWS_DEFAULT_PROFILE;
};

/**
 * .what = bar the ec2 metadata service in `env`, so the instance role can never stand in for keyrack creds.
 * .why  = with the bar set, the sdk credential chain cannot fall through to a dev box's instance role
 *         and pass against resources the test never meant to touch. it lands after the
 *         cred export, since an imds profile fails the export under a bar.
 */
const setAwsEc2MetadataBarIntoEnv = (context: {
  env: NodeJS.ProcessEnv;
}): void => {
  context.env[AWS_EC2_METADATA_BAR_KEY] = 'true';
};

/**
 * .what = splice the sso profile's static creds into `env` and remove AWS_PROFILE, so every aws
 *         caller in the suite authenticates with those creds.
 * .why  = both aws sdks prefer AWS_PROFILE over static env creds when both are present: v3's
 *         default provider skips `fromEnv` once AWS_PROFILE is set (sdk-aws-lambda's LambdaClient is
 *         v3), and v2 cannot derive an sso profile from AWS_PROFILE at all. a splice of static creds
 *         and a removal of AWS_PROFILE makes both use them. this is the single practice-owned guard,
 *         so every repo that invokes lambdas in tests inherits it rather than rediscovers it after
 *         an opaque credential failure. it is shared by both jest envs (acceptance + integration)
 *         via useKeyrack, so the gap is guarded once.
 * .note = `env` is injected so the splice + the AWS_PROFILE removal are clamped without a real
 *         process.env mutation; the caller passes process.env. `exportCreds` is injected too, so the
 *         whole path is a pure fn with both boundaries mockable.
 * .note = the splice is scoped to an `AWS_`-prefixed allowlist, never every key the cli emits. `aws
 *         configure export-credentials --format env` emits only `AWS_*` creds today; the allowlist
 *         keeps a future cli line, a proxy banner, or a nested-util var out of the shared process
 *         env (no hidden side effect on an unrelated key). the AWS_PROFILE removal is deliberate and must
 *         persist for the suite lifetime — the sdk prefers AWS_PROFILE over static creds, so a "restore"
 *         would reintroduce the exact auth-against-no-target bug this guard exists to close; it is
 *         scoped to the injected `env`, so a test clamps it without a real process.env edit.
 */
const AWS_CRED_KEY_PREFIX = 'AWS_';
export const spliceAwsStaticCredsIntoEnv = (
  input: { profile: string },
  context: {
    env: NodeJS.ProcessEnv;
    exportCreds?: typeof exportAwsCredentialsFromSsoProfile;
  },
): void => {
  const exportCreds = context.exportCreds ?? exportAwsCredentialsFromSsoProfile;

  // splice only the `AWS_`-prefixed creds — never an arbitrary key the cli happens to emit
  const creds = exportCreds({ profile: input.profile }, { env: context.env });
  for (const [key, value] of Object.entries(creds))
    if (key.startsWith(AWS_CRED_KEY_PREFIX)) context.env[key] = value;

  // the sdk prefers a profile over static creds when both are set, so remove both profile keys
  clearAwsProfileKeysFromEnv({ env: context.env });
};

/**
 * .what = read the sso profile from `env.AWS_PROFILE`, or throw a ConstraintError that names the fix.
 * .why  = both aws jest envs need an sso profile, which keyrack.source sets from the consumer's
 *         `.agent/keyrack.yml`. when that manifest never declares AWS_PROFILE, keyrack sets no key
 *         and this guard fires — so the error must name the exact key to add, not blame
 *         keyrack.source (which did its job). the gap: the practice cannot ship the consumer's
 *         keyrack.yml (it is a gitignored, consumer-local file), so it instead tells the consumer
 *         precisely what to declare, and every aws consumer inherits that one coherent guard+message
 *         (an error that names the fix) rather than re-derive it from an opaque credential miss.
 * .note = caller-must-fix (the manifest lacks a key), so a ConstraintError (exit 2). `env` is
 *         injected so both the present and absent paths are clamped without a real process.env read;
 *         the caller passes process.env.
 */
export const getOneAwsSsoProfileFromEnv = (
  input: Record<string, never>,
  context: { env: NodeJS.ProcessEnv },
): string => {
  const profile = context.env.AWS_PROFILE;
  if (!profile)
    throw new ConstraintError(
      'AWS_PROFILE not set. declare it in .agent/keyrack.yml (under env.test, and env.all so every access sources it), so keyrack.source() can set it.',
      { key: 'AWS_PROFILE', manifest: '.agent/keyrack.yml' },
    );
  return profile;
};

/**
 * .what = cast an ACCESS value to a keyrack env, or throw a ConstraintError that names the fix
 * .why  = an unknown access must stop at once, before keyrack sources it and ACCESS is pinned to it;
 *         both resolvers in this file read an access through this one cast
 */
const asKeyrackEnv = (input: { access: string }): 'test' | 'prep' | 'prod' => {
  if (
    input.access === 'test' ||
    input.access === 'prep' ||
    input.access === 'prod'
  )
    return input.access;
  throw new ConstraintError(
    `ACCESS=${input.access} is not a known access. set ACCESS=test|prep|prod.`,
    { access: input.access },
  );
};

/**
 * .what = source aws credentials from keyrack for the run's access and export them to `process.env`
 *         in one call — the single entrypoint the jest prepares, the schema connection config, and
 *         each operator command use for credential setup.
 * .why  = a caller must not hand-roll the keyrack.source -> set ACCESS -> static-cred export
 *         sequence inline; that spreads one concern across every caller and drifts between them. one
 *         shared orchestrator over the injectable leaves lets a caller read one line rather than
 *         re-derive the sequence. it composes the injectable leaves above, so each leaf stays
 *         testable without the orchestrator.
 * .note = a bare call with `ACCESS` unset sources `test` and pins `ACCESS=test`. a command that
 *         needs prep or prod access runs with `ACCESS=prep` (or `prod`), or calls
 *         `useKeyrack({ env: 'prep' })`. an `ACCESS` outside test|prep|prod throws a ConstraintError.
 * .how  =
 *   1. skip in CI (credentials arrive from secrets, not keyrack)
 *   2. skip if the consumer declares no `.agent/keyrack.yml`
 *   3. keyrack.source for the access (sets AWS_PROFILE): the merged manifest lenient, then each
 *      own key strict when the mode is strict
 *   4. pin ACCESS for sdk-environment, `test` included
 *   5. when the consumer requires aws auth and no static creds are present, export the sso
 *      profile's static creds via the shared static-cred guard
 *   6. clear AWS_PROFILE and AWS_DEFAULT_PROFILE so the sdk prefers the static creds, then bar the
 *      ec2 metadata service
 * .note = `mode` defaults to `lenient` (the org useKeyrack default). when the repo declares aws
 *         auth, the mode is `strict` regardless, so an absent aws key fails loud.
 * .note = strict gates only the keys the repo itself declares: its `.agent/keyrack.yml` sections,
 *         plus each manifest it extends from its own `.agent/repo=.this/` tree. the merged manifest
 *         (which adds every role manifest the repo extends from other packages) is sourced
 *         `lenient`, so a role key is injected when granted and never refuses a test boot; then
 *         each own key is sourced `strict` by name. a role key is an agent's key, read when the
 *         agent acts, never by the repo's tests.
 * .note = when the repo declares aws auth, the ec2 metadata service is barred
 *         (`AWS_EC2_METADATA_DISABLED=true`), so the sdk credential chain can never fall through to a
 *         dev box's instance role and pass against resources the test never meant to touch.
 *         the bar lands after keyrack.source and after the cred export, so neither keyrack's vault
 *         read nor the export meets it, on the first call in a process. an imds profile fails the
 *         export under a bar, so the export gets a child env without the bar. that strip is the
 *         guard the export rests on, since it also keeps a bar the parent env set off the export.
 *         the order is depth. the bar is set in a `finally`, so a failed export still leaves the
 *         process barred. one call on the joined path means no sdk caller runs before the bar.
 * .note = the strip overrides a parent bar for the export child alone. a profile that reads imds is
 *         the only one a bar can break, so the override cannot cancel a bar anyone wants there.
 * .note = called once per run from the `jest.*.prepare.ts` globalSetup; jest workers fork
 *         after globalSetup, so they inherit the env it sets. `provision/schema/connection.config.js`
 *         and each operator command call it too, so it lives in `src/infra/`.
 *         the `.prep.ts` suffix marks a prep-time file: `tsconfig.build.json` excludes every
 *         `*.prep.ts` the way it excludes `*.test.ts`, so it never reaches `dist/` beside the
 *         `rhachet` devDependency it imports. never import it from a deployed handler or from code
 *         a package publishes.
 * .note = every boundary (env, cwd, keyrack, file reads, the cred export) is injectable via
 *         `context`, so each gate is clamped without a real process.env edit or fs read. real
 *         keyrack reads its manifest from `process.cwd()`, so an injected `cwd` is for tests that
 *         also inject `keyrack`; the gate and keyrack read one root only at the default.
 */
export const useKeyrack = (
  input?: {
    env?: 'test' | 'prep' | 'prod';
    owner?: string;
    mode?: 'strict' | 'lenient';
  },
  context: {
    env?: NodeJS.ProcessEnv;
    cwd?: string;
    keyrack?: {
      source: (input: {
        env: string;
        owner: string;
        key?: string;
        mode?: 'strict' | 'lenient';
      }) => void;
    };
    readText?: (input: { path: string }) => string | null;
    exportCreds?: typeof exportAwsCredentialsFromSsoProfile;
  } = {},
): void => {
  const processEnv = context.env ?? process.env;
  const cwd = context.cwd ?? process.cwd();
  const keyrackSdk = context.keyrack ?? keyrack;
  const readText = context.readText ?? readTextOrNull;
  const owner = input?.owner ?? 'ehmpath';

  // skip in CI — credentials arrive from secrets, not from a local keyrack
  if (processEnv.CI) return;

  // an aws account in declapract.use.yml marks an aws consumer, with or without a keyrack manifest
  const isAwsAccountDeclared = isAwsAuthDeclared({
    useYmlText: readText({ path: join(cwd, 'declapract.use.yml') }),
  });

  // no keyrack manifest: naught to source. an aws consumer still gets the metadata bar, so the
  // instance role never stands in for the creds the shell supplies
  const manifestText = readText({ path: join(cwd, KEYRACK_MANIFEST_PATH) });
  if (manifestText === null && isAwsAccountDeclared)
    setAwsEc2MetadataBarIntoEnv({ env: processEnv });
  if (manifestText === null) return;

  // read the access only once keyrack will source it, so a skipped run never reads ACCESS
  const env =
    input?.env ?? asKeyrackEnv({ access: processEnv.ACCESS ?? 'test' });

  // source the merged manifest lenient, so a role key the repo never declared never refuses the run.
  // it runs first, so a manifest keyrack cannot read is reported by keyrack itself
  keyrackSdk.source({ env, owner, mode: 'lenient' });

  // read the keys the repo itself declares, across its root manifest and every repo=.this extend.
  // the walk runs on every boot: an own manifest it cannot read refuses by name, since it may
  // declare the AWS_PROFILE that gates the metadata bar below
  const keysOwn = getAllOwnKeyrackKeyNames(
    { manifest: { path: KEYRACK_MANIFEST_PATH, text: manifestText }, cwd, env },
    { readText },
  );

  // only aws consumers need the metadata bar, strict mode, and the static-cred export. either source
  // marks one: an aws account in declapract.use.yml, or an AWS_PROFILE any own manifest declares,
  // so a repo with no declapract.use.yml keeps the bar
  const requiresAwsAuth =
    isAwsAccountDeclared || keysOwn.includes('AWS_PROFILE');

  // strict under aws auth, else the caller's mode (lenient by default)
  const mode = requiresAwsAuth ? 'strict' : (input?.mode ?? 'lenient');

  // under strict, gate each key the repo itself declares, by name; an absent own key refuses.
  // a refusal here names a key the repo's own tests read: set it in keyrack, never relax the mode
  if (mode === 'strict')
    for (const key of keysOwn)
      keyrackSdk.source({ env, owner, key, mode: 'strict' });

  // pin ACCESS for sdk-environment on every access, `test` included, so it never falls to the aws
  // account alias, which reads a test account shared with prep as `prep`
  processEnv.ACCESS = env;
  if (!requiresAwsAuth) return;

  try {
    // export the sso profile's static creds before the bar, since an imds profile fails under one
    if (!processEnv.AWS_ACCESS_KEY_ID) {
      const awsSsoProfile = getOneAwsSsoProfileFromEnv({}, { env: processEnv });
      spliceAwsStaticCredsIntoEnv(
        { profile: awsSsoProfile },
        { env: processEnv, exportCreds: context.exportCreds },
      );
    }

    // clear both profile keys, since the sdk prefers a profile over static creds
    clearAwsProfileKeysFromEnv({ env: processEnv });
  } finally {
    // bar the ec2 metadata service on every exit, so a caller that catches a failed export still
    // never meets the instance role in place of keyrack creds
    setAwsEc2MetadataBarIntoEnv({ env: processEnv });
  }
};

// the repo's own keyrack manifest, named from the repo root, as each `extends` entry is
const KEYRACK_MANIFEST_PATH = '.agent/keyrack.yml';

// the prefix of an extend the repo declares for itself; any other extend is another package's role
const KEYRACK_OWN_EXTEND_PREFIX = '.agent/repo=.this/';

/**
 * .what = cast a value to a plain record of unknown values, or null when it is no record.
 * .why  = the one narrow the yaml reads share: a parsed value is `unknown`, and a record rebuilt
 *         from its own entries reaches `Record<string, unknown>` with no `as` cast.
 */
const asRecordOfUnknownOrNull = (input: {
  value: unknown;
}): Record<string, unknown> | null => {
  if (typeof input.value !== 'object' || input.value === null) return null;
  if (Array.isArray(input.value)) return null;
  return Object.fromEntries(Object.entries(input.value));
};

/**
 * .what = parse one keyrack manifest's text into its top-level record.
 * .why  = the shared parse of the own-key reads. it refuses what rhachet's own manifest load
 *         refuses (invalid yaml, a root that is no record), so the gate never reads a shape keyrack
 *         rejects, and a typo surfaces as a ConstraintError that names the file.
 */
const asKeyrackManifestRecord = (input: {
  manifest: { path: string; text: string };
}): Record<string, unknown> => {
  // parse the yaml; a yaml error is caller-must-fix, named with its file and cause. any other
  // throw is a fault in this code or the lib, so it is rethrown as is, never relabeled
  const parsed = ((): unknown => {
    try {
      return parseYaml(input.manifest.text);
    } catch (error) {
      if (!(error instanceof YAMLError)) throw error;
      throw new ConstraintError(
        `keyrack manifest has invalid yaml: ${input.manifest.path}. fix the yaml, then rerun`,
        { path: input.manifest.path, cause: error },
      );
    }
  })();

  // refuse a root that is no record (a list, a scalar, an empty file), as keyrack does
  const record = asRecordOfUnknownOrNull({ value: parsed });
  if (record === null)
    throw new ConstraintError(
      `keyrack manifest root must be a record: ${input.manifest.path}. declare org and env.* sections at its top level`,
      { path: input.manifest.path },
    );
  return record;
};

/**
 * .what = decide whether a value is a string.
 * .why  = the type guard the yaml reads use to narrow a parsed list with no cast.
 */
const isString = (value: unknown): value is string => typeof value === 'string';

/**
 * .what = list the extends of a keyrack manifest that the repo declares for itself: each entry under
 *         `.agent/repo=.this/`.
 * .why  = a `repo=.this` manifest lists keys the repo's own code reads, so its keys are own. an
 *         extend under `.agent/repo=<pkg>/` is another package's role manifest: an agent's keys,
 *         never the repo's.
 * .note = `extends` must be a list of paths, as keyrack requires; any other shape refuses.
 * .note = each path is cast to its canonical posix form before the prefix test, so
 *         `./.agent/repo=.this/x` is own and `.agent/repo=.this/../repo=<pkg>/x` (another
 *         package's manifest) is not.
 */
export const getAllOwnKeyrackManifestPaths = (input: {
  manifest: { path: string; text: string };
}): string[] => {
  const extendsValue = asKeyrackManifestRecord(input).extends;
  if (extendsValue === undefined) return [];
  if (!Array.isArray(extendsValue) || !extendsValue.every(isString))
    throw new ConstraintError(
      `keyrack manifest extends must be a list of paths: ${input.manifest.path}. list each extend on its own line, as \`- <path>\``,
      { path: input.manifest.path },
    );
  return Array.from(extendsValue, (path) => posix.normalize(path)).filter(
    (path) => path.startsWith(KEYRACK_OWN_EXTEND_PREFIX),
  );
};

/**
 * .what = read one keyrack manifest the repo extends, by its path from the repo root.
 * .why  = an own extend that names no file is caller-must-fix, so it refuses with the path, as
 *         keyrack's own load does.
 */
const getOneKeyrackManifestByPath = (
  input: { path: string; cwd: string },
  context: { readText: (input: { path: string }) => string | null },
): { path: string; text: string } => {
  const text = context.readText({ path: join(input.cwd, input.path) });
  if (text === null)
    throw new ConstraintError(
      `extended keyrack manifest not found: ${input.path}. create it, or drop it from extends`,
      { path: input.path },
    );
  return { path: input.path, text };
};

/**
 * .what = read each manifest the repo declares for itself: the given one, then each `repo=.this`
 *         extend it names, and theirs in turn.
 * .why  = the own-key gate reads exactly these. it follows own extends as deep as keyrack does, so
 *         a nested own manifest stays strict; a role manifest from another package is never read.
 * .note = `pathsAbove` carries the chain of manifests that led here; an extend back into that chain
 *         is a cycle, and refuses as keyrack's own load refuses it. keyrack also refuses a diamond
 *         (two own extends that share one), in the lenient bulk source that runs first; this walk
 *         reads the shared file once per branch, and the key dedupe absorbs it.
 * .note = in a strict boot, every refusal here is a drift guard: the lenient bulk source has already
 *         hydrated the same manifests and refused any shape keyrack rejects.
 */
const getAllOwnKeyrackManifests = (
  input: {
    manifest: { path: string; text: string };
    cwd: string;
    pathsAbove: string[];
  },
  context: { readText: (input: { path: string }) => string | null },
): Array<{ path: string; text: string }> => {
  const manifestsNested = getAllOwnKeyrackManifestPaths({
    manifest: input.manifest,
  }).flatMap((path) => {
    // refuse an extend back into the chain, as keyrack does
    if (input.pathsAbove.includes(path))
      throw new ConstraintError(
        `circular extends in keyrack manifest: ${input.manifest.path} extends ${path}, already in the chain. drop that extend from ${input.manifest.path}`,
        { path, extendedBy: input.manifest.path, pathsAbove: input.pathsAbove },
      );

    // read it, then walk its own extends in turn
    return getAllOwnKeyrackManifests(
      {
        manifest: getOneKeyrackManifestByPath(
          { path, cwd: input.cwd },
          context,
        ),
        cwd: input.cwd,
        pathsAbove: [...input.pathsAbove, path],
      },
      context,
    );
  });
  return [input.manifest, ...manifestsNested];
};

/**
 * .what = cast one entry of a keyrack env section to its key name, in each shape keyrack reads:
 *         `- KEY`, `- key: KEY` (with `is-optional-if-has`, `grade`, `reaches`), `- KEY: <grade>`,
 *         and `- KEY: { reaches }`.
 * .why  = an own key declared in any shape must reach the strict gate; a shape the gate skipped
 *         would leave that key lenient with no word. an entry keyrack refuses refuses here too.
 */
const asKeyrackKeyNameFromEntry = (input: {
  entry: unknown;
  path: string;
}): string => {
  // a bare name
  if (typeof input.entry === 'string') return input.entry;

  // a record: its `key` when that names the key, else its first field name
  const record = asRecordOfUnknownOrNull({ value: input.entry });
  if (record === null)
    throw new ConstraintError(
      `invalid key entry in keyrack manifest: ${input.path}. declare each key as a name or a record`,
      { path: input.path, entry: input.entry },
    );
  if (typeof record.key === 'string') return record.key;
  const [name] = Object.keys(record);
  if (name === undefined)
    throw new ConstraintError(
      `empty key entry in keyrack manifest: ${input.path}. each key entry must name its key`,
      { path: input.path },
    );
  return name;
};

/**
 * .what = list the entries of the `env.all` and `env.<env>` sections of one manifest.
 * .why  = the sections the own-key gate reads; keyrack expands `env.all` into each env.
 * .note = a section that is no list (null, absent, or another shape) declares no key, as keyrack
 *         reads it.
 */
const getAllKeyrackEntriesForEnv = (input: {
  manifest: { path: string; text: string };
  env: string;
}): unknown[] => {
  const record = asKeyrackManifestRecord({ manifest: input.manifest });
  return [record['env.all'], record[`env.${input.env}`]].flatMap((section) =>
    Array.isArray(section) ? section : [],
  );
};

/**
 * .what = collect the deduped key names declared under `env.all` and `env.<env>` across the given
 *         manifests.
 * .why  = the own-key gate sources each name once, strict. a key listed in both sections, or in two
 *         manifests, is still one key.
 */
export const getAllKeyrackKeyNamesForEnv = (input: {
  manifests: Array<{ path: string; text: string }>;
  env: string;
}): string[] => {
  const names = input.manifests.flatMap((manifest) =>
    Array.from(
      getAllKeyrackEntriesForEnv({ manifest, env: input.env }),
      (entry) => asKeyrackKeyNameFromEntry({ entry, path: manifest.path }),
    ),
  );
  return [...new Set(names)];
};

/**
 * .what = collect the deduped key names the repo itself declares for an env: across its root
 *         manifest and each `repo=.this` manifest it extends, as deep as they nest.
 * .why  = the one list the aws-auth read and the strict gate share; the walk's chain of paths
 *         stays inside, so the caller names only what it reads.
 */
const getAllOwnKeyrackKeyNames = (
  input: { manifest: { path: string; text: string }; cwd: string; env: string },
  context: { readText: (input: { path: string }) => string | null },
): string[] =>
  getAllKeyrackKeyNamesForEnv({
    manifests: getAllOwnKeyrackManifests(
      {
        manifest: input.manifest,
        cwd: input.cwd,
        pathsAbove: [input.manifest.path],
      },
      context,
    ),
    env: input.env,
  });

/**
 * .what = decide whether a parsed yaml value declares a value: a non-blank scalar, or a record or
 *         list with at least one entry.
 * .why  = `awsAccountId: '123'` and a per-access record (`prep:` / `prod:`) each declare an account;
 *         an empty string, a null, or an empty record does not.
 */
const isYamlValueDeclared = (input: { value: unknown }): boolean => {
  if (input.value === null || input.value === undefined) return false;
  if (typeof input.value === 'string') return input.value.trim() !== '';
  if (typeof input.value === 'object')
    return Object.keys(input.value).length > 0;
  return true;
};

/**
 * .what = list every value an `awsAccountId` key has, at any depth of a parsed yaml document.
 * .why  = the key sits under `variables:` today; a walk reads it wherever the document puts it, in
 *         block or flow style alike.
 */
const getAllAwsAccountIdValues = (input: { node: unknown }): unknown[] => {
  if (Array.isArray(input.node))
    return input.node.flatMap((node) => getAllAwsAccountIdValues({ node }));
  const record = asRecordOfUnknownOrNull({ value: input.node });
  if (record === null) return [];
  return Object.entries(record).flatMap(([key, value]) => [
    ...(key === 'awsAccountId' ? [value] : []),
    ...getAllAwsAccountIdValues({ node: value }),
  ]);
};

/**
 * .what = decide whether a repo's `declapract.use.yml` declares an aws account: an
 *         `awsAccountId` KEY with a value, a scalar or a per-access record.
 * .why  = this gates the ec2 metadata bar and strict keyrack mode, so a wrong answer is a security
 *         defect. it reads the parsed document, never the text: a comment, or a longer key that has
 *         the name in it, declares naught, and a flow-style record (`{ awsAccountId: 1 }`) declares an
 *         account as a block one does. a line scan read the flow style as no account, so failed open
 * .note = absent file (`null`) declares no aws account. an unparseable file refuses by name, rather
 *         than read as no account and drop the bar
 */
export const isAwsAuthDeclared = (input: {
  useYmlText: string | null;
}): boolean => {
  if (input.useYmlText === null) return false;

  // parse the yaml; a yaml error is caller-must-fix, named with its file. any other throw is rethrown
  const parsed = ((): unknown => {
    try {
      return parseYaml(input.useYmlText);
    } catch (error) {
      if (!(error instanceof YAMLError)) throw error;
      throw new ConstraintError(
        'declapract.use.yml has invalid yaml, so whether it declares an aws account is unknown. fix the yaml, then rerun',
        { path: 'declapract.use.yml', cause: error },
      );
    }
  })();

  return getAllAwsAccountIdValues({ node: parsed }).some((value) =>
    isYamlValueDeclared({ value }),
  );
};

/**
 * .what = read a file's text, or null when it is absent.
 * .why  = the sole fs read of useKeyrack, named so the orchestrator composes it and a test injects
 *         an in-memory view in its place.
 */
const readTextOrNull = (input: { path: string }): string | null => {
  if (!existsSync(input.path)) return null;
  return readFileSync(input.path, 'utf8');
};

/**
 * .what = decide which keyrack env an acceptance run sources: ACCESS when set, `test` for an
 *         in-process run (LOCALLY=true) or a ci runner, else throw.
 * .why  = a cloud acceptance run acts with prep or prod access. a silent `ACCESS ?? 'test'` fallback
 *         sourced test credentials for a run that needs prep access, and the run hung rather than failed.
 *         the run must name the access it has, so the error names the fix.
 * .note = pure: the env is injected, so every branch is clamped with no process.env read.
 */
export const getOneKeyrackEnvForAcceptance = (input: {
  env: NodeJS.ProcessEnv;
}): 'test' | 'prep' | 'prod' => {
  const access = input.env.ACCESS;

  // an explicit access wins, once it names a real access
  if (access) return asKeyrackEnv({ access });

  // an in-process run, or a ci runner (keyrack skips there), holds the test access
  if (input.env.LOCALLY === 'true' || input.env.CI) return 'test';

  // a cloud run with no named access must not guess
  throw new ConstraintError(
    'no ACCESS set for a cloud acceptance run. set ACCESS=prep|prod, or LOCALLY=true for an in-process run.',
    { access: null, locally: input.env.LOCALLY ?? null },
  );
};
