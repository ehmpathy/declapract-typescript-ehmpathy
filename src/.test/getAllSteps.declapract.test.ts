import { getError, given, then, when } from 'test-fns';

import { getAllSteps } from './getAllSteps';

describe('getAllSteps', () => {
  given('[case1] a job with a steps list of plain records', () => {
    when('[t0] the steps are read', () => {
      then('it returns them as plain records', () => {
        const steps = [{ name: 'a' }, { name: 'b' }];
        expect(getAllSteps({ job: { steps } })).toEqual(steps);
      });
    });
  });

  given('[case2] a job with no steps list', () => {
    when('[t0] the steps are read', () => {
      then('it returns an empty list, since a call of a reusable workflow has no steps', () => {
        expect(
          getAllSteps({ job: { uses: './.github/workflows/x.yml' } }),
        ).toEqual([]);
      });
    });
  });

  given('[case3] a job that is not a plain record', () => {
    when('[t0] the steps are read', () => {
      then('it fails loud', async () => {
        const error = await getError(async () =>
          getAllSteps({ job: 'not-a-job' }),
        );
        expect(error).toBeInstanceOf(Error);
        expect(error.message).toContain('workflow job is not a plain record');
      });
    });
  });

  given('[case4] a job with a steps value that is not a list', () => {
    when('[t0] the steps are read', () => {
      then('it fails loud', async () => {
        const error = await getError(async () =>
          getAllSteps({ job: { steps: { name: 'a' } } }),
        );
        expect(error).toBeInstanceOf(Error);
        expect(error.message).toContain('steps value that is not a list');
      });
    });
  });

  given('[case5] a job with a step that is not a plain record', () => {
    when('[t0] the steps are read', () => {
      then('it fails loud', async () => {
        const error = await getError(async () =>
          getAllSteps({ job: { steps: [{ name: 'a' }, 'scalar'] } }),
        );
        expect(error).toBeInstanceOf(Error);
        expect(error.message).toContain('step that is not a plain record');
      });
    });
  });
});
