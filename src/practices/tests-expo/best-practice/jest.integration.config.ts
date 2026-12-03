/**
 * @jest-config-loader esbuild-register
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { ConstraintError } from 'helpful-errors';
import type { Config } from 'jest';

// ensure tests run in utc, like they will on cicd and on server; https://stackoverflow.com/a/56277249/15593329
process.env.TZ = 'UTC';

// ensure tests run like on local machines, so snapshots are equal on local && cicd
process.env.FORCE_COLOR = 'true';

// this checkout's root as a regex, escaped: jest pastes `<rootDir>` into a pattern raw, so a `(` or
// `+` in the path would break an anchor and let `.agent/` and `.temp/` suites run again
const rootDirPattern = __dirname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// the repo-local excludes seam: an optional `jest.integration.excludes.ts` beside this config, which
// default-exports an array of testPathIgnorePatterns (e.g. a live-api `*.real` suite that ci has no
// credential for). this template is rewritten on upgrade, so a repo keeps its excludes in that file,
// which the practice never writes. no-op when the file is absent.
const excludesPath = join(__dirname, 'jest.integration.excludes.ts');
const excludesLoaded = existsSync(excludesPath) ? require(excludesPath) : [];
const excludesFound: unknown = excludesLoaded.default ?? excludesLoaded;

// a non-array export would spread into one pattern per char and ignore every suite: refuse it
const isExcludesShape = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((pattern) => typeof pattern === 'string');
if (!isExcludesShape(excludesFound))
  throw new ConstraintError('jest.integration.excludes.ts must default-export an array of testPathIgnorePatterns strings', {
    excludesPath,
    found: excludesFound,
    hint: "e.g. export default ['/src/contract/.*real'];",
  });
const excludes: string[] = excludesFound;

// https://jestjs.io/docs/configuration
const config: Config = {
  // jest-expo/web = a single jsdom project with react-native-web + expo module
  // resolution, so integration tests that reach the expo/react-native boundary load
  // under jsdom.
  preset: 'jest-expo/web',

  verbose: true,
  reporters: [
    ['default', { summaryThreshold: 0 }], // ensure we always get a failure summary at the bottom, to avoid the hunt
    ['test-fns/slowtest.reporter.jest', { slow: '10s', output: '.log/slowtest/integration.report.json' }],
  ],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    '^@assets/(.*)$': '<rootDir>/assets/$1',
  },
  // pnpm-nested react-native/expo ESM must still transform (see jest.unit.config.ts).
  transformIgnorePatterns: [
    'node_modules/.pnpm/(?!.*(react-native|@react-native|expo|@expo|@unimodules|unimodules|@react-navigation|react-navigation|sentry-expo|native-base|@sentry))',
    'node_modules/(?!.pnpm)(?!(jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?|react-navigation|@react-navigation|@unimodules|unimodules|sentry-expo|native-base|@sentry)',
  ],
  testMatch: [
    '**/*.integration.test.{ts,tsx}',
    '**/*._.intg.test.{ts,tsx}', // the `._.` kind seam; both suffix forms match
    '!**/.agent/.actors/**', // rhachet host-local state; holds a scratch clone of this repo, whose suites are not ours
    '!**/.agent/.cache/**',
    '!**/.yalc/**',
  ],
  // skip `.agent/` but for `.agent/repo=.this/`: rhachet roles, host-local clones, and the rmsafe trash
  // live there; a test there would run as ours, and a snapshot there would read as obsolete (the haste
  // map scans it). `.agent/repo=.this/` holds this repo's own skills and suites, so those run.
  // skip `.temp/` too: scratch clones live there
  testPathIgnorePatterns: ['/node_modules/', `${rootDirPattern}/\\.agent/(?!repo=\\.this(/|$))`, `${rootDirPattern}/\\.temp/`, ...excludes],
  modulePathIgnorePatterns: [`${rootDirPattern}/\\.agent/(?!repo=\\.this(/|$))`, `${rootDirPattern}/\\.temp/`],
  setupFilesAfterEnv: ['./jest.integration.env.ts'],

  // reclaim every temp dir genTempDir made this run (test-fns autoprune). jest needs BOTH keys;
  // one without the other stamps and never reclaims. the globalSetup COMPOSES the livedb wake
  // (an expo app reaches the shared cluster via its gateway) with autoprune's setup.
  globalSetup: './jest.integration.prepare.ts',
  globalTeardown: 'test-fns/autoprune.teardown.jest',

  // use 50% of threads to leave headroom for other processes
  maxWorkers: '50%', // https://stackoverflow.com/questions/71287710/why-does-jest-run-faster-with-maxworkers-50
};

// eslint-disable-next-line import/no-default-export
export default config;
