import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { asWorkflowParts } from '../utils/asWorkflowParts';
import { getAllSteps } from './getAllSteps';
import { isTunnelStep } from './isTunnelStep';

const PRACTICES_DIR = join(__dirname, '../practices');

/**
 * .what = every job of every shipped workflow template, in every practice, that opens a vpc tunnel
 * .why  = one list for the clamp and the upgrade proof, so a tunnel job in a new file or a new
 *         practice reddens one place. sorted, because the directory order is the file system's and
 *         differs by machine
 */
export const getAllTunnelSites = (): {
  practice: string;
  file: string;
  name: string;
  job: unknown;
  dir: string;
}[] =>
  readdirSync(PRACTICES_DIR)
    .sort()
    .flatMap((practice) => {
      const dir = join(
        PRACTICES_DIR,
        practice,
        'best-practice/.github/workflows',
      );
      if (!existsSync(dir)) return [];
      return readdirSync(dir)
        .filter((file) => file.endsWith('.yml') || file.endsWith('.yaml'))
        .sort()
        .flatMap((file) =>
          Object.entries(
            asWorkflowParts({
              contents: readFileSync(join(dir, file), 'utf8'),
            }).jobs,
          )
            .filter(([, job]) =>
              getAllSteps({ job }).some((step) => isTunnelStep({ step })),
            )
            .flatMap(([name, job]) => [{ practice, file, name, job, dir }]),
        );
    });
