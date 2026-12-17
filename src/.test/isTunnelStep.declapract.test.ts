import { given, then, when } from 'test-fns';

import { isTunnelStep } from './isTunnelStep';

describe('isTunnelStep', () => {
  given('[case1] a step that runs the tunnel skill', () => {
    when('[t0] the step is read', () => {
      then('it is an open', () => {
        expect(
          isTunnelStep({
            step: { run: 'npx rhx use.vpc.tunnel --env ${{ inputs.access }}' },
          }),
        ).toEqual(true);
      });
    });
  });

  given('[case2] a step that runs the tunnel skill with --close', () => {
    when('[t0] the step is read', () => {
      then('it is not an open, since a close with no open is no tunnel site', () => {
        expect(
          isTunnelStep({
            step: {
              run: 'npx rhx use.vpc.tunnel --env ${{ inputs.access }} --close',
            },
          }),
        ).toEqual(false);
      });
    });
  });

  given('[case3] a step that runs another skill', () => {
    when('[t0] the step is read', () => {
      then('it is not an open', () => {
        expect(isTunnelStep({ step: { run: 'npx rhx use.testdb' } })).toEqual(
          false,
        );
      });
    });
  });

  given('[case4] a step with no run', () => {
    when('[t0] the step is read', () => {
      then('it is not an open', () => {
        expect(
          isTunnelStep({ step: { uses: 'actions/checkout@v4' } }),
        ).toEqual(false);
      });
    });
  });
});
