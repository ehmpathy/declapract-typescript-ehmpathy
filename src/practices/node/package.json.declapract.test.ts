import { getError, given, then, when } from 'test-fns';

import {
  asExtantPackageName,
  getOneDeclaredPackageJson,
} from './best-practice/package.json.declapract';

describe('node package.json extant name read', () => {
  given('[case1] a package.json that is not json', () => {
    // .teeth = read a parse failure as no name and the declared name applies whole: the package is renamed
    then('the read fails loud with a ConstraintError that names the fix', async () => {
      const error = await getError(async () =>
        asExtantPackageName({ text: '{ "name": "@ehmpathy/as-command", }' }),
      );
      expect(error.constructor.name).toEqual('ConstraintError');
      expect(error.message).toContain('package.json could not be parsed as json');
      expect(error.message).toMatchSnapshot('the refusal a consumer reads');
    });
  });

  given('[case2] a package.json with a name', () => {
    then('the name is read', () => {
      expect(asExtantPackageName({ text: '{ "name": "@ehmpathy/as-command" }' })).toEqual(
        '@ehmpathy/as-command',
      );
    });
  });

  given('[case3] a package.json with no name', () => {
    then('the read is null', () => {
      expect(asExtantPackageName({ text: '{ "version": "1.0.0" }' })).toBeNull();
    });
  });
});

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
