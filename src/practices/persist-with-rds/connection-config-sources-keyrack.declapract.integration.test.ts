import fs from 'fs';
import path from 'path';
import { given, then, when } from 'test-fns';

/**
 * .what = clamps the provision connection config's call of `useKeyrack`
 * .why  = schema control reads the config through `getConfig`, which resolves ssm refs; without a
 *         keyrack source first, a local provision reads no credentials. the call must sit before
 *         `getConfig`, and the config must import the one practice copy at `src/infra/`
 * .note = a ci run is a no-op in `useKeyrack`, clamped in `useKeyrack.prep.ts.declapract.test.ts`
 *         (`useKeyrack, the ACCESS pin`); this clamp covers the wire that calls it
 */
const CONNECTION_CONFIG = path.join(
  __dirname,
  'best-practice',
  'provision',
  'schema',
  'connection.config.js',
);

describe('connection.config.js sources keyrack before it reads config', () => {
  given('[case1] the shipped connection config', () => {
    const contents = fs.readFileSync(CONNECTION_CONFIG, 'utf-8');

    when('[t0] its imports are read', () => {
      then('it imports useKeyrack from the practice copy at src/infra', () => {
        expect(contents).toContain(
          "const { useKeyrack } = require('../../src/infra/useKeyrack.prep');",
        );
      });

      then('it imports no copy from src/.test or src/utils, or a hand copy at src/infra', () => {
        expect(contents).not.toContain('.test/useKeyrack');
        expect(contents).not.toContain('utils/useKeyrack');
        expect(contents).not.toContain("infra/useKeyrack')");
      });
    });

    when('[t1] the call order in the credentials promise is read', () => {
      const indexOfUseKeyrack = contents.indexOf('  useKeyrack();');
      const indexOfGetConfig = contents.indexOf('await getConfig()');

      then('useKeyrack is called bare, once', () => {
        expect(indexOfUseKeyrack).toBeGreaterThan(-1);
        expect(contents.split('useKeyrack();').length - 1).toEqual(1);
      });

      then('the useKeyrack call lands before getConfig', () => {
        expect(indexOfGetConfig).toBeGreaterThan(-1);
        expect(indexOfUseKeyrack).toBeLessThan(indexOfGetConfig);
      });

      then('the config matches snapshot', () => {
        expect(contents).toMatchSnapshot();
      });
    });
  });
});
