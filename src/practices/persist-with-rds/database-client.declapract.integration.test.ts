import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { given, then, useBeforeAll, when } from 'test-fns';
import ts from '@typescript/typescript6';

import { getAllDiagnosticsFromTscBinary } from '../../.test/getAllDiagnosticsFromTscBinary';
import { getModuleExportsFromTsSource } from '../../utils/getModuleExportsFromTsSource';
import { isPgClientWithoutSsl } from '../../utils/withPgClientSslDeclared';
import { asDatabaseClientSsl } from './best-practice/src/utils/database/asDatabaseClientSsl';

/**
 * .what = proves the pg client the persist-with-rds templates build: every client verifies tls
 *         (#652), carries the connect and query bounds (#664), and the factory takes a `mode`
 *         whose readonly path reads the plan grant and the for-plan role (#673)
 * .why = a postgres 17 cluster forces ssl, so a plaintext client stops to connect the moment the
 *        cluster upgrades; a client with no bounds hangs a lambda on a cluster that accepts the
 *        socket and never answers; a plan job that connects as the crud role reads a secret its
 *        oidc grant is denied. all three live in bytes no adopter may edit, so they are caught here
 * .teeth = drop `ssl:` or `...databaseClientTimeouts` from getOneDatabaseConnection.ts and case1
 *          reddens; drop the `mode` input and case2 reddens with TS2554; read `role.crud` under the
 *          plan grant and case2 reddens with TS2322 (a password that may be absent)
 * .note = `pg`, `helpful-errors`, `iso-time`, config, and environment are stubbed in memory, so the
 *         check needs none of them installed. [case2] runs twice: the 6.0 compiler api, then the
 *         installed typescript 7 binary adopters compile with. INTEGRATION by `rule.forbid.unit.remote-boundaries`:
 *         it reads the shipped templates off the filesystem
 */

const BEST_PRACTICE_DIR = join(__dirname, 'best-practice');
const TEMPLATE_DIR = join(BEST_PRACTICE_DIR, 'src/utils/database');
const FIXTURE_ROOT = '/fixture';

/**
 * .what = every `.ts` template under a dir, as a path relative to the best-practice root
 */
const getAllTemplates = (input: { dir: string }): string[] =>
  readdirSync(input.dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(input.dir, entry.name);
    if (entry.isDirectory()) return getAllTemplates({ dir: path });
    if (!entry.name.endsWith('.ts') || entry.name.includes('.declapract.'))
      return [];
    return [relative(BEST_PRACTICE_DIR, path)];
  });

// the strictest options the typescript-node practice emits, over an in-memory fixture root
const COMPILER_OPTIONS: ts.CompilerOptions = {
  strict: true,
  noUncheckedIndexedAccess: true,
  noImplicitReturns: true,
  noFallthroughCasesInSwitch: true,
  allowUnreachableCode: false,
  exactOptionalPropertyTypes: false,
  esModuleInterop: true,
  target: ts.ScriptTarget.ES2020,
  lib: ['lib.es2020.d.ts'],
  module: ts.ModuleKind.Node16,
  moduleResolution: ts.ModuleResolutionKind.Node16,
  paths: { '@/*': [join(FIXTURE_ROOT, '*')] }, // absolute, so no baseUrl (removed in typescript 7)
  types: ['node'],
  typeRoots: [join(__dirname, '../../../node_modules/@types')],
  noEmit: true,
};

// the same options in tsconfig form, for the installed typescript 7 binary
const TSCONFIG_OPTIONS = {
  strict: true,
  noUncheckedIndexedAccess: true,
  noImplicitReturns: true,
  noFallthroughCasesInSwitch: true,
  allowUnreachableCode: false,
  exactOptionalPropertyTypes: false,
  esModuleInterop: true,
  target: 'es2020',
  lib: ['es2020'],
  module: 'node16',
  moduleResolution: 'node16',
  paths: { '@/*': ['./*'] },
  types: ['node'],
  typeRoots: [join(__dirname, '../../../node_modules/@types')],
  noEmit: true,
};

/**
 * .what = the in-memory stand-ins for the packages and app modules the factory imports
 * .why = each declares only the shape the factory reads, so a wrong read reddens the check
 */
const STUBS: Record<string, string> = {
  'node_modules/pg/index.d.ts': `
import type { ConnectionOptions } from 'node:tls';
export interface QueryResultRow { [column: string]: any }
export interface QueryResult<R extends QueryResultRow = any> { rows: R[] }
export interface ClientConfig {
  host?: string; port?: number; user?: string; password?: string; database?: string;
  ssl?: boolean | ConnectionOptions; connectionTimeoutMillis?: number; query_timeout?: number;
}
export declare class Client {
  constructor(config: ClientConfig);
  connect(): Promise<void>;
  query<R extends QueryResultRow = any>(sql: string, values?: unknown[]): Promise<QueryResult<R>>;
  end(): Promise<void>;
}
declare const pg: { types: { setTypeParser: (oid: number, parse: (value: string) => unknown) => void } };
export default pg;
`,
  'node_modules/helpful-errors/index.d.ts': `
export declare class HelpfulError extends Error { constructor(message: string, metadata?: Record<string, unknown>); }
export declare class UnexpectedCodePathError extends HelpfulError {}
export declare class ConstraintError extends HelpfulError {}
`,
  'node_modules/iso-time/index.d.ts': `
export type IsoTimeStamp = string;
export type IsoDuration = { milliseconds?: number; seconds?: number; minutes?: number };
export declare const toMilliseconds: (input: IsoDuration) => number;
export declare const now: () => IsoTimeStamp;
export declare const getDuration: (input: { of: { range: { since: IsoTimeStamp; until: IsoTimeStamp } } }) => IsoDuration;
`,
  'src/utils/environment.ts': `
export declare const getEnvironment: () => Promise<{
  access: 'test' | 'prep' | 'prod';
  server: 'cloud@aws.lambda' | 'local@node';
}>;
`,
  'src/utils/config/getConfig.ts': `
type Grant = 'plan' | 'apply';
type Secret<TGrant extends Grant> = TGrant extends 'plan' ? string | undefined : string;
export type Config<TGrant extends Grant = 'apply'> = {
  database: {
    target: { database: string; schema: string };
    role: {
      cicd: {
        'for-plan': { username: string; password: string };
        'for-apply': { username: string; password: Secret<TGrant> };
      };
      crud: { username: string; password: Secret<TGrant> };
    };
    tunnel: {
      local: { host: string; port: number };
      lambda: { host: string; port: number } | null;
    };
  };
};
export declare const getConfig: <TGrant extends Grant = 'apply'>(
  input?: { grant: TGrant | null },
) => Promise<Config<TGrant>>;
`,
};

/**
 * .what = the calls an adopter makes on the factory
 * .why = the bare call must keep its sense, and a mode outside the two must not compile
 */
const CALLERS = `
import { getOneDatabaseConnection } from './getOneDatabaseConnection';

export const connections = async () => [
  await getOneDatabaseConnection(),
  await getOneDatabaseConnection({ mode: 'readwrite' }),
  await getOneDatabaseConnection({ mode: 'readonly' }),
];

// @ts-expect-error: only readwrite and readonly are modes
export const forbidden = () => getOneDatabaseConnection({ mode: 'admin' });
`;

/**
 * .what = type-check an in-memory fixture and return each diagnostic as one line
 */
const getDiagnostics = (input: { files: Record<string, string> }): string[] => {
  const files = Object.fromEntries(
    Object.entries(input.files).map(([path, source]) => [
      `${FIXTURE_ROOT}/${path}`,
      source,
    ]),
  );
  const host = ts.createCompilerHost(COMPILER_OPTIONS);
  const readFileBase = host.readFile.bind(host);
  const getSourceFileBase = host.getSourceFile.bind(host);
  const fileExistsBase = host.fileExists.bind(host);
  host.fileExists = (fileName) => fileName in files || fileExistsBase(fileName);
  host.directoryExists = (directoryName) =>
    Object.keys(files).some((path) => path.startsWith(`${directoryName}/`)) ||
    ts.sys.directoryExists(directoryName);
  host.readFile = (fileName) => files[fileName] ?? readFileBase(fileName);
  host.getSourceFile = (fileName, languageVersion, ...rest) => {
    const fixture = files[fileName];
    if (fixture !== undefined)
      return ts.createSourceFile(fileName, fixture, languageVersion, true);
    return getSourceFileBase(fileName, languageVersion, ...rest);
  };
  const program = ts.createProgram({
    rootNames: Object.keys(files),
    options: COMPILER_OPTIONS,
    host,
  });
  return ts.getPreEmitDiagnostics(program).map((diagnostic) => {
    const where = diagnostic.file
      ? `${diagnostic.file.fileName.replace(`${FIXTURE_ROOT}/`, '')}:${
          diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start ?? 0)
            .line + 1
        }`
      : '(global)';
    return `${where} TS${diagnostic.code}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`;
  });
};

describe('persist-with-rds pg client (#652, #664, #673)', () => {
  const readTemplate = (name: string) =>
    readFileSync(join(TEMPLATE_DIR, name), 'utf8');

  given('[case1] every template that builds a pg Client', () => {
    const clients = getAllTemplates({ dir: BEST_PRACTICE_DIR })
      .map((path) => ({
        path,
        source: readFileSync(join(BEST_PRACTICE_DIR, path), 'utf8'),
      }))
      .filter(({ source }) => /new (pg\.)?Client\(/.test(source));

    then('at least one is found, so the clamp is not vacuous', () => {
      expect(clients.map(({ path }) => path)).toContain(
        'src/utils/database/getOneDatabaseConnection.ts',
      );
    });

    then('each declares verified tls', () => {
      expect(
        clients
          .filter(({ source }) => isPgClientWithoutSsl({ source }))
          .map(({ path }) => path),
      ).toEqual([]);
    });

    then('each carries the connect and query bounds', () => {
      expect(
        clients
          .filter(({ source }) => !source.includes('...databaseClientTimeouts'))
          .map(({ path }) => path),
      ).toEqual([]);
    });
  });

  given('[case2] the factory, its tls, and its bounds, where they land', () => {
    const files = {
      ...STUBS,
      'src/utils/database/getOneDatabaseConnection.ts': readTemplate('getOneDatabaseConnection.ts'),
      'src/utils/database/asDatabaseClientSsl.ts': readTemplate('asDatabaseClientSsl.ts'),
      'src/utils/database/rdsCaBundleUsEast1.ts': readTemplate('rdsCaBundleUsEast1.ts'),
      'src/utils/database/databaseClientTimeouts.ts': readTemplate('databaseClientTimeouts.ts'),
      'src/utils/database/getOneDatabasePort.ts': readTemplate('getOneDatabasePort.ts'),
      'src/utils/database/callers.ts': CALLERS,
    };

    when('[t0] tsc runs over them and the calls an adopter makes', () => {
      const diagnostics = useBeforeAll(async () => ({ lines: getDiagnostics({ files }) }));

      then('no diagnostic points into the factory or its callers', () => {
        expect(diagnostics.lines).toEqual([]);
      });
    });

    when('[t1] the installed typescript 7 binary runs over the same files', () => {
      // adopters compile these templates with typescript 7, not the 6.0 checker of [t0]
      const checked = useBeforeAll(async () =>
        getAllDiagnosticsFromTscBinary({
          slug: 'database-client-tsc7',
          files,
          roots: Object.keys(files).filter((path) => !path.startsWith('node_modules/')),
          compilerOptions: TSCONFIG_OPTIONS,
        }),
      );

      then('typescript 7 finds no diagnostic in the factory or its callers', () => {
        expect(checked.version).toMatch(/Version 7\./);
        expect(checked.diagnostics).toEqual([]);
      });
    });
  });

  given('[case3] the readonly mode of the factory', () => {
    const factory = readTemplate('getOneDatabaseConnection.ts');

    then('the bare call stays readwrite', () => {
      expect(factory).toContain(
        "input: { mode: 'readwrite' | 'readonly' } = { mode: 'readwrite' }",
      );
    });

    then('readonly reads the plan grant and connects as the for-plan role', () => {
      expect(factory).toContain("await getConfig({ grant: 'plan' })");
      expect(factory).toContain("config.database.role.cicd['for-plan']");
    });

    then('readonly marks the session read only, and says it is a guard, not a boundary', () => {
      expect(factory).toContain(
        "await client.query('SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY;')",
      );
      expect(factory).toContain('not a security boundary');
    });
  });

  given('[case4] the ssl options for each kind of endpoint', () => {
    then('a null endpoint (the local testdb) connects plain', () => {
      expect(asDatabaseClientSsl({ clusterEndpoint: null })).toEqual(false);
    });

    then('a us-east-1 endpoint verifies against the rds roots', () => {
      const ssl = asDatabaseClientSsl({
        clusterEndpoint: 'surfdb.cluster-abc123.us-east-1.rds.amazonaws.com',
      });
      expect(ssl && ssl.rejectUnauthorized).toEqual(true);
      expect(ssl && String(ssl.ca)).toContain('-----BEGIN CERTIFICATE-----');
    });

    then('an endpoint in another region fails loud, with a hint', () => {
      expect(() =>
        asDatabaseClientSsl({
          clusterEndpoint: 'surfdb.cluster-abc123.eu-west-2.rds.amazonaws.com',
        }),
      ).toThrow('not in us-east-1');
    });
  });

  given('[case5] a connect that faults (#794)', () => {
    /**
     * .what = run the factory over a fake pg whose connects follow a queued sequence of outcomes
     * .why = proves which faults earn the one retry, and that the retry builds a fresh client
     * .note = the clock reads the first connect's start, then `faultAfterSeconds` later at each read after
     */
    const runFactory = async (input: {
      connects: (Error | null)[];
      faultAfterSeconds: number;
    }) => {
      // .note = deliberate mutation: a stand-in for pg's stateful Client, scoped to one run;
      //         each connect pops the next queued outcome, and each construction is counted
      const outcomes = [...input.connects];
      const clientsBuilt: string[] = [];
      const clockReads: string[] = [];
      const clockSince = Date.parse('2026-01-01T00:00:00.000Z');
      const clockNow = (): string => {
        const offset = clockReads.length === 0 ? 0 : input.faultAfterSeconds * 1000;
        const stamp = new Date(clockSince + offset).toISOString();
        clockReads.push(stamp);
        return stamp;
      };
      class FakeClient {
        public connect = async () => {
          const fault = outcomes.shift() ?? null;
          if (fault) throw fault;
        };
        public query = async () => ({ rows: [] });
        public end = async () => undefined;
        constructor() {
          clientsBuilt.push('client');
        }
      }
      // .note = deliberate mutation: each pause the factory asks for, in order; the real timer still runs
      const pauses: number[] = [];
      const stubs: Record<string, unknown> = {
        __timer: {
          setTimeout: (done: () => void, pause: number) => {
            pauses.push(pause);
            return setTimeout(done, pause);
          },
        },
        'helpful-errors': { HelpfulError: Error, UnexpectedCodePathError: Error },
        'iso-time': {
          now: clockNow,
          getDuration: (args: { of: { range: { since: string; until: string } } }) => ({
            milliseconds: Date.parse(args.of.range.until) - Date.parse(args.of.range.since),
          }),
          toMilliseconds: (args: { milliseconds?: number; seconds?: number }) =>
            (args.milliseconds ?? 0) + (args.seconds ?? 0) * 1000,
        },
        // .note = `__esModule` marks the stub as an es module, so the emitted interop helper reads its
        //         `default` as the template's `import pg` (typescript 6 emits that helper by default)
        pg: { __esModule: true, default: { types: { setTypeParser: () => undefined } }, Client: FakeClient },
        '@/src/utils/config/getConfig': {
          getConfig: async () => ({
            database: {
              target: { database: 'surfdb', schema: 'surf' },
              role: { crud: { username: 'crud', password: 'pw' } },
              tunnel: { local: { host: 'localhost', port: 7821 }, lambda: null },
            },
          }),
        },
        '@/src/utils/environment': {
          getEnvironment: async () => ({ access: 'test', server: 'local@node' }),
        },
        './asDatabaseClientSsl': { asDatabaseClientSsl: () => false },
        './databaseClientTimeouts': { databaseClientTimeouts: {} },
        './getOneDatabasePort': { getOneDatabasePort: () => 7821 },
      };
      const { getOneDatabaseConnection } = getModuleExportsFromTsSource<{
        getOneDatabaseConnection: () => Promise<unknown>;
      }>({
        // the template's `setTimeout` reads from the timer stub, so each pause it asks for is recorded
        source: `const { setTimeout } = require('__timer');\n${readTemplate('getOneDatabaseConnection.ts')}`,
        requireStub: (id) => {
          if (!(id in stubs)) throw new Error(`no stub for require('${id}')`);
          return stubs[id];
        },
      });
      const wallSince = Date.now();
      const error = await getOneDatabaseConnection!().then(
        () => null,
        (caught: unknown) => caught,
      );
      return { clientsBuilt: clientsBuilt.length, error, wallMs: Date.now() - wallSince, pauses };
    };
    const asPgError = (input: { message: string; code: string | null }) =>
      Object.assign(new Error(input.message), input.code ? { code: input.code } : {});

    const CASES = [
      { why: 'a reset socket retries once on a fresh client, then connects', connects: [asPgError({ message: 'read ECONNRESET', code: 'ECONNRESET' })], faultAfterSeconds: 1, clientsBuilt: 2, surfaces: null },
      { why: 'a full cluster (53300) retries once on a fresh client, then connects', connects: [asPgError({ message: 'sorry, too many clients already', code: '53300' })], faultAfterSeconds: 1, clientsBuilt: 2, surfaces: null },
      { why: 'a reset socket at the 5s window edge still earns the retry', connects: [asPgError({ message: 'read ECONNRESET', code: 'ECONNRESET' })], faultAfterSeconds: 5, clientsBuilt: 2, surfaces: null },
      { why: 'a reset socket late in the first connect surfaces with no retry, so a second connect cannot outlast the lambda', connects: [asPgError({ message: 'read ECONNRESET', code: 'ECONNRESET' })], faultAfterSeconds: 34, clientsBuilt: 1, surfaces: 0 },
      { why: "a transient fault twice surfaces the retry's own fault, after the one retry", connects: [asPgError({ message: 'read ECONNRESET', code: 'ECONNRESET' }), asPgError({ message: 'read ECONNRESET, on the retry', code: 'ECONNRESET' })], faultAfterSeconds: 1, clientsBuilt: 2, surfaces: 1 },
      { why: 'a connect timeout surfaces with no retry, so the lambda is not outlasted', connects: [asPgError({ message: 'Connection terminated due to connection timeout', code: null })], faultAfterSeconds: 35, clientsBuilt: 1, surfaces: 0 },
      { why: 'an auth fault (28P01) surfaces with no retry', connects: [asPgError({ message: 'password authentication failed', code: '28P01' })], faultAfterSeconds: 1, clientsBuilt: 1, surfaces: 0 },
      { why: 'a clean connect builds one client', connects: [], faultAfterSeconds: 1, clientsBuilt: 1, surfaces: null },
    ];
    when('[t0] the factory connects through each queued sequence of outcomes', () => {
      for (const thisCase of CASES)
        then(thisCase.why, async () => {
          const result = await runFactory({
            connects: thisCase.connects,
            faultAfterSeconds: thisCase.faultAfterSeconds,
          });
          expect(result.clientsBuilt).toEqual(thisCase.clientsBuilt);
          // the caller meets the exact fault named (the first connect's, or the retry's), never a wrap
          expect(result.error).toBe(
            thisCase.surfaces === null ? null : thisCase.connects[thisCase.surfaces],
          );
          // a retry waits 250-750ms first, so lambdas that met one full cluster do not retry in step
          if (thisCase.clientsBuilt === 2) expect(result.wallMs).toBeGreaterThanOrEqual(240);
          // exactly one pause, within its jitter bounds, and only where a retry ran
          if (thisCase.clientsBuilt === 2) expect(result.pauses).toHaveLength(1);
          if (thisCase.clientsBuilt === 2) expect(result.pauses[0]).toBeGreaterThanOrEqual(250);
          if (thisCase.clientsBuilt === 2) expect(result.pauses[0]).toBeLessThanOrEqual(750);
          if (thisCase.clientsBuilt === 1) expect(result.pauses).toEqual([]);
        });
    });
  });

  given('[case6] the ci wake of the shared cluster (#794)', () => {
    when('[t0] the shipped .test.yml step order is read', () => {
      const workflow = readFileSync(
        join(__dirname, '../cicd-common/best-practice/.github/workflows/.test.yml'),
        'utf8',
      );
      const stepNames = [...workflow.matchAll(/- name: (\S+)/g)].map((match) => match[1]);

      then('each wake of prep follows a build, so no build-long idle lets it pause again', () => {
        const wakes = stepNames.flatMap((name, index) => (name === 'start:livedb:prep' ? [index] : []));
        expect(wakes.length).toBeGreaterThan(0);
        for (const index of wakes) expect(stepNames[index - 1]).toEqual('build');
      });
    });
  });

  given('[case7] the connect and query bounds (#794)', () => {
    // the shipped module, with iso-time's `toMilliseconds` stood in for its seconds form
    const { databaseClientTimeouts } = getModuleExportsFromTsSource<{
      databaseClientTimeouts: { connectionTimeoutMillis: number; query_timeout: number };
    }>({
      source: readTemplate('databaseClientTimeouts.ts'),
      requireStub: (id) => {
        if (id !== 'iso-time') throw new Error(`no stub for require('${id}')`);
        return { toMilliseconds: (input: { seconds: number }) => input.seconds * 1000 };
      },
    });

    when('[t0] the shipped bounds are read', () => {
      then('the connect bound is 35s, so it outlasts a 19-30s aurora resume', () => {
        expect(databaseClientTimeouts!.connectionTimeoutMillis).toEqual(35_000);
      });

      then('the query bound holds at 30s, so no query a service runs today is cut', () => {
        expect(databaseClientTimeouts!.query_timeout).toEqual(30_000);
      });

      then('each bound sits under the 60s lambda timeout, so the error surfaces before a kill', () => {
        expect(databaseClientTimeouts!.connectionTimeoutMillis).toBeLessThan(60_000);
        expect(databaseClientTimeouts!.query_timeout).toBeLessThan(60_000);
      });
    });
  });
});
