import { MalfunctionError } from 'helpful-errors';

import { isPlainMap } from '../utils/asWorkflowParts';

/**
 * .what = the steps of one parsed workflow job, as plain records
 * .why  = narrows the yaml node once, so each case reads fields without a cast. a job with no steps
 *         list (a call of a reusable workflow) yields an empty list. a job node or a step that is
 *         not a plain record fails loud: a step dropped from the list could hide one that follows
 *         the close
 */
export const getAllSteps = (input: {
  job: unknown;
}): Record<string, unknown>[] => {
  // a job node must be a plain record
  if (!isPlainMap(input.job))
    throw new MalfunctionError('workflow job is not a plain record', {
      job: input.job,
      hint: 'declare each job of the shipped template as a yaml record of keys',
    });

  // no steps list is a call of a reusable workflow, so no steps
  if (input.job.steps === undefined) return [];

  // a steps value that is not a list is a malformed template, never a call of a reusable workflow
  if (!Array.isArray(input.job.steps))
    throw new MalfunctionError(
      'workflow job has a steps value that is not a list',
      {
        job: input.job,
        hint: 'declare steps of the shipped template as a yaml list',
      },
    );

  // every step must be a plain record, else the last-step case could miss a later step
  const steps = input.job.steps.filter(isPlainMap);
  if (steps.length !== input.job.steps.length)
    throw new MalfunctionError(
      'workflow job has a step that is not a plain record',
      {
        job: input.job,
        hint: 'declare each step of the shipped template as a yaml record, never a scalar or list',
      },
    );
  return steps;
};
