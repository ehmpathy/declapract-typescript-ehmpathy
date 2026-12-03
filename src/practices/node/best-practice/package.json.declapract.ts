import { FileCheckType, type FileContentsFunction } from 'declapract';
import { ConstraintError } from 'helpful-errors';

import { existsSync } from 'node:fs';
import { readFile } from '../../../utils/readFile';

/**
 * .what = the package.json the practice declares, with an extant scoped `name` kept
 * .why  = [#815] one variable, `projectName`, built both the npm name and the github urls. a scoped
 *         package (`@ehmpathy/as-command`) whose repo slug lacks the scope (`as-command`) could not
 *         satisfy both, so every upgrade renamed it. the extant `name` is kept when it ends in
 *         `/<projectName>`; the repo urls still read `projectName`
 * .note = an unscoped, absent, or foreign name is not kept: the declared `name` applies as before
 * .note = a deliberate keep of the adopter's value (`rule.forbid.special-case-fixes`, its exception):
 *         an npm name is the package's published identity, so a rewrite would orphan every
 *         consumer of it. the keep is narrow (only a scoped name of this very project) and the
 *         template shape still wins for every other name
 */
export const getOneDeclaredPackageJson = (input: {
  declared: Record<string, any>;
  extantName: string | null;
  projectName: string;
}): Record<string, any> => {
  const isScopedNameOfProject =
    typeof input.extantName === 'string' &&
    input.extantName.startsWith('@') &&
    input.extantName.endsWith(`/${input.projectName}`);
  if (!isScopedNameOfProject) return input.declared;
  return { ...input.declared, name: input.extantName };
};

/**
 * .what = the `name` of a consumer's package.json text, or null where it has no string name
 * .why  = an unparseable package.json read as "no name" would let the declared name apply whole,
 *         and rename the package: the #815 loss, on a file already broken. it fails loud instead,
 *         and names the file and the fix
 */
export const asExtantPackageName = (input: { text: string }): string | null => {
  const parsed = (() => {
    try {
      return JSON.parse(input.text);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      throw new ConstraintError(
        'package.json could not be parsed as json, so its name could not be kept',
        {
          hint: 'fix the json syntax of package.json (the cause names the position), then rerun the plan',
          cause: error,
        },
      );
    }
  })();
  const name = parsed?.name;
  return typeof name === 'string' ? name : null;
};

/**
 * .what = read the `name` of the consumer's package.json, or null where the file is absent
 */
const getOneExtantName = async (input: {
  projectRoot: string;
}): Promise<string | null> => {
  const filePath = `${input.projectRoot}/package.json`;
  if (!existsSync(filePath)) return null;
  return asExtantPackageName({ text: await readFile({ filePath }) });
};

/**
 * .what = the declared package.json, with the consumer's scoped name kept where it is this project's
 * .why  = [#815] the template name alone renamed every scoped package on upgrade
 */
export const contents: FileContentsFunction = async (context) => {
  const declared = JSON.parse(
    await readFile({ filePath: `${__dirname}/package.json` }),
  );
  const extantName = await getOneExtantName({
    projectRoot: context.getProjectRootDirectory(),
  });
  const projectName = String(context.projectVariables.projectName);
  return `${JSON.stringify(getOneDeclaredPackageJson({ declared, extantName, projectName }), null, 2)}\n`;
};

export const check = FileCheckType.CONTAINS;
