import { FileCheckType, type FileFixFunction } from 'declapract';

/**
 * .what = remove the slow-test report from its old home in .github/workflows/
 * .why  = the report moved to .github/actions/report-slow-tests/, beside the action that runs it;
 *         the workflows dir holds only what github triggers, so the old copy is dead weight
 */
export const check = FileCheckType.EXISTS;

export const fix: FileFixFunction = () => {
  return { contents: null }; // delete the file; its replacement lands from best-practice
};
