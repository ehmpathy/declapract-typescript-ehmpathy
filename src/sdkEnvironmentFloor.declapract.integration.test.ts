import fs from 'fs/promises';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { executeApply } from 'declapract';
import { MalfunctionError } from 'helpful-errors';
import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

import { getPlanOutputFromDeclapract } from './.test/getPlanOutputFromDeclapract';

// a scoped plan + apply still evaluates the whole practice, so grant a generous limit
jest.setTimeout(180_000);

const PRACTICES_DIR = path.join(__dirname, 'practices');

/**
 * .what = one practice's best-practice package.json template, as raw text, or null where it has none
 */
const getOneTemplateText = (input: { practice: string }): string | null => {
  const templatePath = path.join(PRACTICES_DIR, input.practice, 'best-practice', 'package.json');
  return existsSync(templatePath) ? readFileSync(templatePath, 'utf-8') : null;
};

/**
 * .what = every practice whose package.json template declares sdk-environment as a dep
 * .why  = a third declarer must meet the same cases and the same agreement, so the list is read
 *         from the templates, never typed by hand
 */
const getAllDeclarers = (): string[] =>
  readdirSync(PRACTICES_DIR)
    .filter((practice) => {
      const text = getOneTemplateText({ practice });
      if (!text) return false;
      const pkg = JSON.parse(text) as Record<string, Record<string, string> | undefined>;
      return 'sdk-environment' in { ...pkg.dependencies, ...pkg.devDependencies };
    })
    .sort();

/**
 * .what = the sdk-environment floor one practice's template declares, read from its own pin
 * .why  = a bump of the floor moves every case below with it, so no test pins the version
 */
const getFloorOf = (input: { practice: string }): string =>
  /"sdk-environment": "@declapract\{check\.minVersion\('([^']+)'\)\}"/.exec(
    getOneTemplateText(input) ?? '',
  )?.[1] ??
  MalfunctionError.throw('practice template declares no sdk-environment floor', {
    practice: input.practice,
  });

/**
 * .what = the version one patch above a floor
 * .why  = an adopter ahead of the floor must be left alone, whatever the floor is
 */
const asVersionAbove = (input: { floor: string }): string => {
  const [major, minor, patch] = input.floor.split('.');
  return `${major}.${minor}.${Number(patch) + 1}`;
};

/**
 * .what = the per-file title lines of a plan: `* [FIX_AUTOMATIC] package.json`, `* [NO_CHANGE] …`
 * .why  = a clean file prints `[NO_CHANGE]`, so a clean verdict is a line seen, never a line absent
 *         (an empty or failed plan would print no title at all)
 */
const getAllPlanTitles = (input: { lines: string[] }): string[] =>
  input.lines
    .filter((line) => /^\s*\* \[[A-Z_]+\] /.test(line))
    .map((line) => line.trim());

/**
 * .what = the plan text an adopter reads: blank lines, the `> took N seconds` line, and the
 *         `evaluated practice` lines cut, the space at each line end cut, the temp dir masked
 * .why  = the evaluation time differs every run, and each `evaluated practice` line prints in the
 *         order its practice finishes, so a snapshot that kept either would flake
 */
const asPlanText = (input: { lines: string[]; tempDir: string }): string =>
  input.lines
    .filter((line) => !/^\s*$/.test(line))
    .filter((line) => !/^\s*> took [\d.]+ seconds$/.test(line))
    .filter((line) => !/^\s*✓ evaluated practice:/.test(line))
    .map((line) => line.trimEnd())
    .join('\n')
    .replaceAll(input.tempDir, '<repo>');

/**
 * .what = true where a dotted version is at or above another, compared part by part
 * .why  = the floor must never fall below the release that carries sdk-environment#18
 */
const isVersionAtLeast = (input: { version: string; least: string }): boolean => {
  const have = input.version.split('.').map(Number);
  const want = input.least.split('.').map(Number);
  const firstDiff = want.findIndex((part, index) => part !== have[index]);
  return firstDiff === -1 || have[firstDiff]! > want[firstDiff]!;
};

// .note = the first sdk-environment release with the cold-process aws account fix (#18)
const VERSION_WITH_FIX = '0.1.7';

/**
 * .what = every output an adopter meets at one value, masked to be stable: both plans in full, the
 *         stderr notice, and the package.json after each apply
 * .why  = each catalog cell is a contract output a reviewer reads in a diff, so each is snapped
 * .note = the keys carry their order, since jest sorts keys: plan, apply, apply, plan. stderr joins
 *         the record only where a notice printed, so its absence is the snapped fact. the fixture
 *         adopter carries a peer dep of each declarer (`@aws-sdk/*`, `sdk-logs`), to show an apply
 *         leaves peers alone, so one practice's snapshot also names the other's deps. the
 *         `above the floor` version is derived from the floor and need not exist on npm
 */
const asSceneRecord = (input: { scene: ReturnType<typeof useFloorScene> }) => {
  const { scene } = input;
  const stderr = scene.planBefore.stderr.replaceAll(scene.tempDir, '<repo>');
  return {
    '1.planBefore': asPlanText({ lines: scene.planBefore.lines, tempDir: scene.tempDir }),
    ...(stderr ? { '1.stderrBefore': stderr } : {}),
    '2.onceApplied': scene.once,
    '3.twiceApplied': scene.twice,
    '4.planAfter': asPlanText({ lines: scene.planAfter.lines, tempDir: scene.tempDir }),
  };
};

/**
 * .what = an adopter repo whose package.json has the given sdk-environment value (or none) in the
 *         given section, planned, applied twice, and planned again — each scoped to package.json.
 *         a named practice runs alone in lambda-service; null runs every declarer together, via
 *         the fixture use case that carries only them
 * .why  = only the real declapract pipeline proves what an adopter at that value meets
 */
const useFloorScene = (input: {
  practice: string | null;
  slug: string;
  version: string | null;
  section: 'dependencies' | 'devDependencies';
}) => {
  const tempDir = genTempDir({
    slug: `declapract-sdk-environment-floor-${input.practice ?? 'declarers'}-${input.slug}`,
    clone: './src/.test/assets/sdk-environment-floor/repo',
    symlink: [
      input.practice
        ? { at: 'declarations', to: 'src' }
        : { at: 'declarations', to: './src/.test/assets/sdk-environment-floor/declarations' },
    ],
  });
  return useBeforeAll(async () => {
    const pkgPath = path.join(tempDir, 'package.json');
    const config = {
      config: path.join(
        tempDir,
        input.practice ? 'declapract.use.yml' : 'declapract.use.declarers.yml',
      ),
    };
    // every apply names its file: the temp repo links this repo's src, and an unscoped apply would
    // write through that link (clamped by integrationApplyScopedOverRealSrc)
    const scope: { practice?: string; file: string } = input.practice
      ? { practice: input.practice, file: 'package.json' }
      : { file: 'package.json' };
    const read = async () => JSON.parse(await fs.readFile(pkgPath, 'utf-8'));

    // set the adopter's sdk-environment value in its section, or leave it absent
    const fixture = await read();
    const section =
      input.version === null
        ? fixture[input.section]
        : { ...fixture[input.section], 'sdk-environment': input.version };
    await fs.writeFile(
      pkgPath,
      `${JSON.stringify({ ...fixture, [input.section]: section }, null, 2)}\n`,
    );

    // plan, apply twice, plan again
    const planBefore = await getPlanOutputFromDeclapract(config, { scope });
    await executeApply({ ...config, ...scope });
    const once = await read();
    await executeApply({ ...config, ...scope });
    const twice = await read();
    const planAfter = await getPlanOutputFromDeclapract(config, { scope });
    return { tempDir, planBefore, once, twice, planAfter };
  });
};

// .note = '0.1.5' is the last sdk-environment release before the floor; it stays below any later
//         floor, so it is a fixed point on purpose, never a stale pin to bump
const VERSION_BELOW = '0.1.5';

// .note = the raw marker declapract's first apply writes for a dep absent from a present
//         package.json (caught: .dream/v2026_10_14.reseed.declapract-contains-json-adds-raw-minversion-markers.md)
const asRawMarker = (input: { floor: string }): string =>
  `@declapract{check.minVersion('${input.floor}')}`;

/**
 * .what = proof of what an adopter meets at each sdk-environment value, against the floor each
 *         declarer practice declares
 * .why  = the floor is how the practices deliver sdk-environment#18 (the cold-process aws account
 *         lookup fix, first on npm in 0.1.7). an adopter below it, on a range, or absent must be
 *         flagged and lifted to exactly the floor; one at or above it, or linked, left alone. and
 *         the declarers must agree, so an adopter of both never meets two floors
 * .teeth = revert either template's floor to '0.1.5': the agreement assert reddens, and that
 *          practice's [case1] reddens, since its adopter at 0.1.5 would no longer be flagged
 */
describe('sdk-environment floor, per declarer practice', () => {
  // read each template once; every case below shares these
  const declarers = getAllDeclarers();
  const floors = declarers.map((practice) => getFloorOf({ practice }));

  given('[case0] the declarer templates', () => {
    when('[t0] each floor is read', () => {
      then('the declarers are found, so no case below can run over an empty list', () => {
        expect(declarers.length).toBeGreaterThan(0);
      });

      then('every declarer declares one floor, so an adopter of both meets one', () => {
        expect(new Set(floors).size).toEqual(1);
      });

      then(`every floor is at or above ${VERSION_WITH_FIX}, the release that carries sdk-environment#18`, () => {
        // the runtime payoff (a cold burst asks aws once) lives in sdk-environment's own suites at
        // the fix release; this repo owns that an adopter can never land below it
        floors.forEach((floor) =>
          expect(isVersionAtLeast({ version: floor, least: VERSION_WITH_FIX })).toEqual(true),
        );
      });
    });
  });

  declarers.forEach((practice, index) => {
    const floor = floors[index]!;

    given(`[case1] an adopter of ${practice} pinned below the floor, at ${VERSION_BELOW}`, () => {
      const scene = useFloorScene({
        practice,
        slug: 'below',
        version: VERSION_BELOW,
        section: 'dependencies',
      });

      when('[t0] the adopter plans', () => {
        // the scene is readable only inside a then, so the text is read on demand
        const getPlanText = () => asPlanText({ lines: scene.planBefore.lines, tempDir: scene.tempDir });

        then('the plan flags the package.json', () => {
          expect(getAllPlanTitles(scene.planBefore)).toEqual(['* [FIX_AUTOMATIC] package.json']);
        });

        then(`the plan names the ${practice} best-practice`, () => {
          expect(getPlanText()).toContain(`practice:${practice}.best-practice (fix:appliable)`);
        });

        then('the plan names the floor', () => {
          expect(getPlanText()).toContain(
            `"sdk-environment": "a version greater than or equal to '${floor}'"`,
          );
        });

        then('the plan names the current version', () => {
          expect(getPlanText()).toContain(`"sdk-environment": "${VERSION_BELOW}"`);
        });
      });

      when('[t1] the adopter applies, applies again, then plans again', () => {
        then('sdk-environment lands exactly on the floor, beside the untouched peers', () => {
          expect(scene.once.dependencies['sdk-environment']).toEqual(floor);
          expect(scene.once.dependencies['sdk-logs']).toEqual('0.9.2');
        });

        then('a second apply is a no-op', () => {
          expect(scene.twice).toEqual(scene.once);
        });

        then('the plan after the apply reports the package.json clean', () => {
          expect(getAllPlanTitles(scene.planAfter)).toEqual(['* [NO_CHANGE] package.json']);
        });

        then('every output matches snapshot', () => {
          expect(asSceneRecord({ scene })).toMatchSnapshot(`${practice} adopter below the floor`);
        });
      });
    });

    given(`[case2] an adopter of ${practice} on a range below the floor, at ^${VERSION_BELOW}`, () => {
      const scene = useFloorScene({
        practice,
        slug: 'range',
        version: `^${VERSION_BELOW}`,
        section: 'dependencies',
      });

      when('[t0] the adopter plans, then applies', () => {
        then('the range is flagged, since a range never meets an exact floor', () => {
          expect(getAllPlanTitles(scene.planBefore)).toEqual(['* [FIX_AUTOMATIC] package.json']);
        });

        then('the range is rewritten to exactly the floor', () => {
          expect(scene.once.dependencies['sdk-environment']).toEqual(floor);
        });

        then('every output matches snapshot', () => {
          expect(asSceneRecord({ scene })).toMatchSnapshot(`${practice} adopter on a range`);
        });
      });
    });

    // .note = the snapshot's `2.onceApplied` shows the raw marker as the adopter's value: that is
    //         declapract's first apply for an absent dep, and the second apply lands the floor
    //         (caught: .dream/v2026_10_14.reseed.declapract-contains-json-adds-raw-minversion-markers.md)
    given(`[case3] an adopter of ${practice} with no sdk-environment at all`, () => {
      const scene = useFloorScene({
        practice,
        slug: 'absent',
        version: null,
        section: 'dependencies',
      });

      when('[t0] the adopter plans, then applies', () => {
        then('the package.json is flagged', () => {
          expect(getAllPlanTitles(scene.planBefore)).toEqual(['* [FIX_AUTOMATIC] package.json']);
        });

        then('the first apply leaves the raw marker, so a second apply is owed', () => {
          // a declapract fix of the marker defect reddens this, the cue to drop the two-apply note
          expect(scene.once.dependencies['sdk-environment']).toEqual(asRawMarker({ floor }));
        });

        then('the second apply settles sdk-environment exactly on the floor', () => {
          expect(scene.twice.dependencies['sdk-environment']).toEqual(floor);
        });

        then('the plan after the applies reports the package.json clean', () => {
          expect(getAllPlanTitles(scene.planAfter)).toEqual(['* [NO_CHANGE] package.json']);
        });

        then('every output matches snapshot', () => {
          expect(asSceneRecord({ scene })).toMatchSnapshot(`${practice} adopter with no sdk-environment`);
        });
      });
    });

    given(`[case4] an adopter of ${practice} pinned at the floor`, () => {
      const scene = useFloorScene({ practice, slug: 'at', version: floor, section: 'dependencies' });

      when('[t0] the adopter plans, then applies', () => {
        then('the package.json is reported clean', () => {
          expect(getAllPlanTitles(scene.planBefore)).toEqual(['* [NO_CHANGE] package.json']);
        });

        then('the pin stays as it was', () => {
          expect(scene.once.dependencies['sdk-environment']).toEqual(floor);
        });

        then('every output matches snapshot', () => {
          expect(asSceneRecord({ scene })).toMatchSnapshot(`${practice} adopter at the floor`);
        });
      });
    });

    // .note = the "above" version is derived from the floor, one patch up, and need not exist on npm
    given(`[case5] an adopter of ${practice} pinned above the floor`, () => {
      const above = asVersionAbove({ floor });
      const scene = useFloorScene({
        practice,
        slug: 'above',
        version: above,
        section: 'dependencies',
      });

      when('[t0] the adopter plans, then applies', () => {
        then('the package.json is reported clean', () => {
          expect(getAllPlanTitles(scene.planBefore)).toEqual(['* [NO_CHANGE] package.json']);
        });

        then('the newer pin is left alone, never lowered to the floor', () => {
          expect(scene.once.dependencies['sdk-environment']).toEqual(above);
        });

        then('every output matches snapshot', () => {
          expect(asSceneRecord({ scene })).toMatchSnapshot(`${practice} adopter above the floor`);
        });
      });
    });

    given(`[case6] an adopter of ${practice} with sdk-environment linked from a local checkout`, () => {
      const scene = useFloorScene({
        practice,
        slug: 'linked',
        version: 'link:../sdk-environment',
        section: 'dependencies',
      });

      when('[t0] the adopter plans, then applies', () => {
        then('the package.json is reported clean, since a link has no version to grade', () => {
          expect(getAllPlanTitles(scene.planBefore)).toEqual(['* [NO_CHANGE] package.json']);
        });

        then('the link is left alone', () => {
          expect(scene.once.dependencies['sdk-environment']).toEqual('link:../sdk-environment');
        });

        then('every output matches snapshot', () => {
          expect(asSceneRecord({ scene })).toMatchSnapshot(`${practice} adopter linked`);
        });
      });
    });

    // .note = the plan after the apply reads clean while the old devDependencies copy stays: the
    //         floor check grades `dependencies` only, and a runtime resolves `dependencies`, which
    //         holds the floor. a known gap, caught: .dream/v2026_12_07.feature.flag-a-stale-sdk-environment-devdependency.md
    given(`[case7] an adopter of ${practice} with sdk-environment below the floor under devDependencies`, () => {
      const scene = useFloorScene({
        practice,
        slug: 'devdep',
        version: VERSION_BELOW,
        section: 'devDependencies',
      });

      when('[t0] the adopter plans, then applies', () => {
        then('the package.json is flagged', () => {
          expect(getAllPlanTitles(scene.planBefore)).toEqual(['* [FIX_AUTOMATIC] package.json']);
        });

        then('two applies settle sdk-environment on the floor under dependencies', () => {
          expect(scene.twice.dependencies['sdk-environment']).toEqual(floor);
        });

        then('the devDependencies copy stays below the floor, so the adopter must drop it by hand', () => {
          expect(scene.twice.devDependencies['sdk-environment']).toEqual(VERSION_BELOW);
        });

        then('the plan after the applies still reports the package.json clean, so the adopter converges', () => {
          expect(getAllPlanTitles(scene.planAfter)).toEqual(['* [NO_CHANGE] package.json']);
        });

        then('every output matches snapshot', () => {
          expect(asSceneRecord({ scene })).toMatchSnapshot(`${practice} adopter with a devDependencies pin`);
        });
      });
    });
  });

  given('[case8] an adopter of every declarer at once, as a lambda-service repo runs', () => {
    const floor = floors[0]!;

    when('[t0] the fixture use case is read', () => {
      then('it carries exactly the declarers the templates declare, so a new one cannot slip past', () => {
        const fixtureUseCases = readFileSync(
          path.join(__dirname, '.test/assets/sdk-environment-floor/declarations/useCases.yml'),
          'utf-8',
        );
        const listed = [...fixtureUseCases.matchAll(/^\s+- ([\w-]+)$/gm)].map((match) => match[1]);
        expect(listed.sort()).toEqual(declarers);
      });
    });

    given(`[case8.1] pinned below the floor, at ${VERSION_BELOW}`, () => {
      const scene = useFloorScene({
        practice: null,
        slug: 'below',
        version: VERSION_BELOW,
        section: 'dependencies',
      });

      when('[t0] the adopter plans, then applies', () => {
        then('one package.json is flagged, with a failed check from every declarer', () => {
          expect(getAllPlanTitles(scene.planBefore)).toEqual(['* [FIX_AUTOMATIC] package.json']);
          const planText = asPlanText({ lines: scene.planBefore.lines, tempDir: scene.tempDir });
          declarers.forEach((practice) =>
            expect(planText).toContain(`practice:${practice}.best-practice (fix:appliable)`),
          );
        });

        then('sdk-environment lands exactly on the one floor', () => {
          expect(scene.once.dependencies['sdk-environment']).toEqual(floor);
        });

        then('every output matches snapshot', () => {
          expect(asSceneRecord({ scene })).toMatchSnapshot('every declarer, below the floor');
        });
      });
    });

    given('[case8.2] with no sdk-environment at all', () => {
      const scene = useFloorScene({
        practice: null,
        slug: 'absent',
        version: null,
        section: 'dependencies',
      });

      when('[t0] the adopter plans, then applies twice', () => {
        then('the package.json is flagged', () => {
          expect(getAllPlanTitles(scene.planBefore)).toEqual(['* [FIX_AUTOMATIC] package.json']);
        });

        then('the first apply already lands the floor, since a later declarer lifts the raw marker an earlier one wrote', () => {
          // the single-declarer shape needs two applies ([case3]); this shape needs one
          expect(scene.once.dependencies['sdk-environment']).toEqual(floor);
        });

        then('two applies settle sdk-environment exactly on the one floor', () => {
          expect(scene.twice.dependencies['sdk-environment']).toEqual(floor);
        });

        then('every output matches snapshot', () => {
          expect(asSceneRecord({ scene })).toMatchSnapshot('every declarer, with no sdk-environment');
        });
      });
    });
  });
});
