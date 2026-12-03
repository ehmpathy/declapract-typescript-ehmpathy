import { given, then, when } from 'test-fns';

import { getOneDeclaredPackageJson } from './best-practice/package.json.declapract';

const declared = {
  name: '@declapract{variable.projectName}',
  repository:
    '@declapract{variable.organizationName}/@declapract{variable.projectName}',
};

const CASES = [
  {
    description: 'a scoped extant name that ends in /<projectName>',
    extantName: '@ehmpathy/as-command',
    name: '@ehmpathy/as-command',
  },
  {
    description: 'an unscoped extant name',
    extantName: 'as-command',
    name: declared.name,
  },
  {
    description: 'a scoped name of a different project',
    extantName: '@ehmpathy/other-project',
    name: declared.name,
  },
  {
    description: 'a name that only ends in the project name, with no scope',
    extantName: 'my-as-command',
    name: declared.name,
  },
  { description: 'no extant name', extantName: null, name: declared.name },
];

describe('node package.json name (#815)', () => {
  CASES.forEach((thisCase) =>
    given(`[#815] ${thisCase.description}`, () => {
      when('the declared package.json is built', () => {
        const output = getOneDeclaredPackageJson({
          declared,
          extantName: thisCase.extantName,
          projectName: 'as-command',
        });

        then(`the name reads ${thisCase.name}`, () => {
          expect(output.name).toEqual(thisCase.name);
        });

        then('the repo url still reads projectName', () => {
          expect(output.repository).toEqual(declared.repository);
        });

        then('the build is a fixed point on its own name', () => {
          const again = getOneDeclaredPackageJson({
            declared,
            extantName: output.name,
            projectName: 'as-command',
          });
          expect(again.name).toEqual(output.name);
        });
      });
    }),
  );
});
