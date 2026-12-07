import fs from 'fs/promises';
import path from 'node:path';

import { executeApply } from 'declapract';
import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

import { getAllTunnelSites } from '../../.test/getAllTunnelSites';

// executeApply is slow (full usecase evaluation), so widen the jest budget
jest.setTimeout(240_000);

/**
 * .what = end-to-end proof of the maintainer upgrade path for the vpc tunnel close, run through the
 *         real declapract apply against a repo whose two tunnel workflows predate the close step
 * .why  = a maintainer who runs `declapract apply` must receive the close step with no manual edit.
 *         that is true only if declapract flags both dot-prefixed, `workflow_call`-only workflows as
 *         drift and converges each to the shipped template. a clamp on the template text cannot
 *         prove it; only a real apply can, and it proves the exact-match claim without a proxy.
 * .note = the apply is scoped by `file`, as a maintainer scopes it to land the workflows alone: the
 *         `package.json` of the repo stays byte for byte as it was, which is the workflows-only
 *         position of the vision (c12). the fixture has the two workflows as shipped before the
 *         close step.
 * .note = hazard: a file-scoped apply lands `--close` in a workflow with no floor raised beside it, so
 *         a consumer that scopes by file runs a close its installed tools may not support, and the
 *         step then fails visible. a whole-practice apply lands the floors beside the workflows once
 *         they exist, and that case is owed with the floors. the structural cure is the fail-loud ask
 *         in the dream file for ghlitch, which gates the pr that ships the floors.
 * .note = owed with the floors, per fulcrum F15: c11 (whole-practice apply raises both floors beside
 *         the workflows) and c18 (the shared raise of the floor pair). a test against a placeholder
 *         version asserts a guess, so the draft status of the pr is the gate until the releases ship.
 * .note = `declapract plan` runs the same checks `apply` converges, so a `before differs from shipped`
 *         read plus the converge to byte equality proves what plan would flag (c12, c13, c15, c16).
 */

const FIXTURE =
  './src/practices/cicd-service/.test/assets/demo-repo-pre-tunnel-close';
const DECLARATIONS_MIRROR = './src/.test/assets/cicd-service/declarations';
const SHIPPED_DIR =
  'src/practices/cicd-service/best-practice/.github/workflows';

// the files come from the one list the clamp reads, so a tunnel job in a new file joins this proof
// with no second edit. the fixture must carry each file, else the read below fails loud
const WORKFLOWS = [
  ...new Set(
    getAllTunnelSites()
      .filter((site) => site.practice === 'cicd-service')
      .flatMap((site) => [site.file]),
  ),
];

/**
 * .what = reads each tunnel workflow with the given reader, as a record by file name
 * .why  = one named read for the shipped copy, the fixture copy before, and the copy after each apply
 */
const getAllWorkflowTexts = async (input: {
  read: (name: string) => Promise<string>;
}): Promise<Record<string, string>> =>
  Object.fromEntries(
    await Promise.all(
      WORKFLOWS.flatMap((name) => [
        input.read(name).then((text) => [name, text] as const),
      ]),
    ),
  );

describe('vpc tunnel close — the maintainer upgrade path, end to end', () => {
  given('[case1] a repo whose tunnel workflows predate the close step', () => {
    const tempDir = genTempDir({
      slug: 'declapract-cicd-service-vpc-tunnel-close-upgrade',
      clone: FIXTURE,
      symlink: [
        { at: 'declarations', to: DECLARATIONS_MIRROR },
        { at: 'node_modules', to: 'node_modules' },
      ],
    });

    const read = (rel: string) => fs.readFile(path.join(tempDir, rel), 'utf-8');
    const config = () => path.join(tempDir, 'declapract.use.rds.yml');
    const workflowAt = (name: string) => `.github/workflows/${name}`;
    const readWorkflowAt = (name: string) => read(workflowAt(name));

    const scene = useBeforeAll(async () => {
      const shipped = await getAllWorkflowTexts({
        read: (name) => fs.readFile(path.join(SHIPPED_DIR, name), 'utf-8'),
      });
      const before = await getAllWorkflowTexts({ read: readWorkflowAt });
      const packageBefore = await read('package.json');

      // each workflow is applied in its own call, as a maintainer scopes it by file
      for (const name of WORKFLOWS)
        await executeApply({ config: config(), file: workflowAt(name) });
      const after1 = await getAllWorkflowTexts({ read: readWorkflowAt });

      for (const name of WORKFLOWS)
        await executeApply({ config: config(), file: workflowAt(name) });
      const after2 = await getAllWorkflowTexts({ read: readWorkflowAt });
      const packageAfter = await read('package.json');
      return { shipped, before, after1, after2, packageBefore, packageAfter };
    }, 230_000);

    when('[t0] before any apply', () => {
      then('each workflow starts as drift: no close step', () => {
        for (const name of WORKFLOWS) {
          expect({
            name,
            closes: scene.before[name]?.includes('vpc:tunnel:close'),
            differs: scene.before[name] !== scene.shipped[name],
          }).toEqual({ name, closes: false, differs: true });
        }
      });
    });

    when('[t1] declapract apply, scoped to the two workflows', () => {

      then('each workflow lands byte for byte as the shipped template, close step and all', () => {
        for (const name of WORKFLOWS) {
          expect({
            name,
            closes: scene.after1[name]?.includes('vpc:tunnel:close'),
            text: scene.after1[name],
          }).toEqual({ name, closes: true, text: scene.shipped[name] });
        }
      });

      // records the file-scoped reach of the apply; it does not prove the floors stay put, and a
      // fixture with the two packages pinned low is owed with the floors
      then('the package.json of the repo stays byte for byte as it was', () => {
        expect(scene.packageAfter).toEqual(scene.packageBefore);
      });
    });

    when('[t2] the journey is read as a whole', () => {
      then('the before, first apply, and second apply of each workflow match snapshot', () => {
        // the shape a maintainer sees: the close step appears with the first apply, the text equals the
        // shipped template, and the second apply changes zero bytes
        expect(
          WORKFLOWS.flatMap((name) => [
            {
              name,
              before: { closes: scene.before[name]?.includes('vpc:tunnel:close') },
              afterFirstApply: {
                closes: scene.after1[name]?.includes('vpc:tunnel:close'),
                equalsShipped: scene.after1[name] === scene.shipped[name],
              },
              afterSecondApply: {
                unchangedFromFirst: scene.after2[name] === scene.after1[name],
              },
            },
          ]),
        ).toMatchSnapshot('vpc tunnel close upgrade journey');
      });
    });

    when('[t3] declapract apply again', () => {
      then('zero bytes change in either workflow', () => {
        expect(scene.after2).toEqual(scene.after1);
      });
    });
  });
});
