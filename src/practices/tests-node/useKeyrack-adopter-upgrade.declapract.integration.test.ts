import fs from 'node:fs/promises';
import path from 'node:path';

import { executeApply } from 'declapract';
import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

// executeApply evaluates the whole practice
jest.setTimeout(240_000);

const TEMPLATE_PATH = path.join(__dirname, 'best-practice/src/infra/useKeyrack.prep.ts');
const TARGET_PATH = 'src/infra/useKeyrack.prep.ts';

// the one source call of the boot before the own-key gate: strict over the whole merged manifest
const SOURCE_CALL_PRIOR = 'keyrackSdk.source({ env, owner, mode });';

// the call the gate makes first: the merged manifest, lenient
const SOURCE_CALL_LENIENT = "keyrackSdk.source({ env, owner, mode: 'lenient' });";

/**
 * .what = proves the adopter journey of the own-key gate: a repo whose
 *         `src/infra/useKeyrack.prep.ts` is the prior boot (one strict source over the merged manifest)
 *         gets the gated template on one `declapract apply`, and a second apply changes no byte.
 * .why  = the fix reaches a halted suite only through this upgrade. the template is an EQUALS
 *         file, so apply must overwrite the prior boot whole; this runs the real pipeline.
 * .teeth = were the template not declared, or not EQUALS, after1 would keep the prior source
 *          call and the gated-template assertion reddens.
 */
describe('useKeyrack adopter upgrade — the prior boot is replaced by the gated template', () => {
  given('[case1] an adopter whose src/infra/useKeyrack.prep.ts still sources strict in bulk', () => {
    const tempDir = genTempDir({
      slug: 'declapract-tests-node-usekeyrack-upgrade',
      // evaluate tests-node alone against the tiny repo
      symlink: [
        { at: 'declarations', to: './src/.test/assets/tests-node-only/declarations' },
        { at: 'node_modules', to: 'node_modules' },
      ],
    });

    const read = () => fs.readFile(path.join(tempDir, TARGET_PATH), 'utf-8');

    const snapshot = useBeforeAll(async () => {
      // the adopter's repo: its use config, and the prior boot
      const template = await fs.readFile(TEMPLATE_PATH, 'utf-8');
      const prior = template.replace(SOURCE_CALL_LENIENT, SOURCE_CALL_PRIOR);
      await fs.writeFile(
        path.join(tempDir, 'declapract.use.yml'),
        "declarations: 'declarations/declapract.declare.yml'\nuseCase: tests-node-only\n",
      );
      await fs.mkdir(path.join(tempDir, 'src/infra'), { recursive: true });
      await fs.writeFile(path.join(tempDir, TARGET_PATH), prior);

      // apply, twice
      const config = path.join(tempDir, 'declapract.use.yml');
      const before = await read();
      await executeApply({ config, practice: 'tests-node', file: TARGET_PATH });
      const after1 = await read();
      await executeApply({ config, practice: 'tests-node', file: TARGET_PATH });
      const after2 = await read();
      return { template, before, after1, after2 };
    }, 230_000);

    when('[t0] declapract apply runs', () => {
      then('the adopter had the prior boot before the apply', () => {
        expect(snapshot.before).toContain(SOURCE_CALL_PRIOR);
        expect(snapshot.before).not.toContain(SOURCE_CALL_LENIENT);
      });

      then('the file now equals the gated template, byte for byte', () => {
        expect(snapshot.after1).toEqual(snapshot.template);
        expect(snapshot.after1).toContain(SOURCE_CALL_LENIENT);
        expect(snapshot.after1).not.toContain(SOURCE_CALL_PRIOR);
      });
    });

    when('[t1] declapract apply runs again', () => {
      then('the file is a fixed point', () => {
        expect(snapshot.after2).toEqual(snapshot.after1);
      });
    });
  });
});
