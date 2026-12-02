import * as fs from 'fs';
import { MalfunctionError } from 'helpful-errors';

/**
 * .what = reads the `test:commits` command a package.json ships
 * .why = every clamp reads the command as shipped, so a drift or an absent key halts with a named error
 */
export const getOneTestCommitsCommand = (input: { packageJson: string }): string => {
  const command = JSON.parse(fs.readFileSync(input.packageJson, 'utf-8')).scripts?.['test:commits'];
  if (typeof command !== 'string')
    throw new MalfunctionError('package.json declares no test:commits', {
      packageJson: input.packageJson,
      hint: 'the practice template and the repo root must each declare scripts["test:commits"]',
    });
  return command;
};
