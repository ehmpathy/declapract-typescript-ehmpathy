import { getError, given, then, useThen, when } from 'test-fns';

import { check, fix } from './best-practice/package.json.declapract';

const asContents = (packageJSON: Record<string, unknown>) =>
  `${JSON.stringify(packageJSON, null, 2)}\n`;

// each `{} as any` context below is a documented cast (rule.forbid.as-cast): these declarations read
// no context field. removal path: a declapract partial-context builder.
describe('domain best-practice package.json', () => {
  given('[#825] a repo with type-fns as a devDependency only', () => {
    const before = asContents({
      name: 'svc-x',
      dependencies: { 'domain-objects': '0.34.0' },
      devDependencies: { 'type-fns': '1.21.3', jest: '29.0.0' },
    });

    when('the check reads it', () => {
      then('it flags the absent runtime entry, with the fix named', async () => {
        const error = await getError(async () => check(before, {} as any));
        expect(error.message).toMatch(/type-fns/);
        expect(error.message).toMatchSnapshot('the reason the plan prints');
      });
    });

    when('the fix runs', () => {
      const result = useThen('the fix runs once, then over its own output', async () => {
        const { contents: once } = await fix(before, {} as any);
        const { contents: twice } = await fix(once!, {} as any);
        return { once: once!, twice };
      });

      then('type-fns sits in dependencies alone, at the floor', () => {
        const pkg = JSON.parse(result.once);
        expect(pkg.dependencies['type-fns']).toEqual('1.21.4');
        expect(pkg.devDependencies['type-fns']).toBeUndefined();
        expect(pkg.devDependencies.jest).toEqual('29.0.0');
        expect(pkg.name).toEqual('svc-x');
      });

      then('the check passes, and a rerun changes zero bytes', () => {
        expect(() => check(result.once, {} as any)).not.toThrow();
        expect(result.twice).toEqual(result.once);
      });
    });
  });

  given('[#825] a repo with type-fns in both sections', () => {
    const before = asContents({
      dependencies: {
        'domain-objects': '0.34.0',
        'type-fns': '1.21.4',
      },
      devDependencies: { 'type-fns': '1.21.3' },
    });

    when('the check reads it', () => {
      then('it flags the twin, with the fix named', async () => {
        const error = await getError(async () => check(before, {} as any));
        expect(error.message).toMatch(/both dependencies and devDependencies/);
        expect(error.message).toMatchSnapshot('the reason the plan prints');
      });
    });

    when('the fix runs', () => {
      then('the twin is dropped, the empty devDependencies section goes, the runtime pin stays', async () => {
        const { contents: once } = await fix(before, {} as any);
        const pkg = JSON.parse(once!);
        expect(pkg.dependencies['type-fns']).toEqual('1.21.4');
        expect(pkg.devDependencies).toBeUndefined();
        expect(() => check(once!, {} as any)).not.toThrow();
      });
    });
  });

  given('[#825] a repo at the floors, with unsorted dependencies and a type-fns twin', () => {
    const before = asContents({
      dependencies: {
        'type-fns': '1.21.4',
        zod: '3.22.0',
        'domain-objects': '0.34.0',
      },
      devDependencies: { 'type-fns': '1.21.3', jest: '29.7.0' },
    });

    when('the fix runs', () => {
      then('only the twin drops: dependencies keep their order, since no floor rose', async () => {
        const { contents: once } = await fix(before, {} as any);
        const pkg = JSON.parse(once!);
        expect(Object.keys(pkg.dependencies)).toEqual(['type-fns', 'zod', 'domain-objects']);
        expect(pkg.devDependencies).toEqual({ jest: '29.7.0' });
      });
    });
  });

  given('[#825] a repo with a higher type-fns devDependency and no runtime entry', () => {
    then('the higher version carries over to dependencies', async () => {
      const before = asContents({
        dependencies: { 'domain-objects': '0.34.0' },
        devDependencies: { 'type-fns': '1.22.0' },
      });
      const { contents } = await fix(before, {} as any);
      expect(JSON.parse(contents!).dependencies['type-fns']).toEqual('1.22.0');
    });
  });

  given('a repo that already meets the floors, with no twin', () => {
    const before = asContents({
      dependencies: { 'domain-objects': '0.35.0', 'type-fns': '1.22.0' },
    });
    then('the check passes, and the fix leaves it as is', async () => {
      expect(() => check(before, {} as any)).not.toThrow();
      expect((await fix(before, {} as any)).contents).toEqual(before);
    });
  });
});
