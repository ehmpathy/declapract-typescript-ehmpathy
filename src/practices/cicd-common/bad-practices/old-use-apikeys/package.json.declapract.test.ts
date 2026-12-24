import { check, fix } from './package.json.declapract';

const asPackageJson = (scripts: Record<string, string>) =>
  JSON.stringify({ name: 'demo', scripts }, null, 2);

describe('old-use-apikeys package.json', () => {
  describe('check', () => {
    it('[#824] flags a test:auth that sources use.apikeys.sh', () => {
      const contents = asPackageJson({
        'test:auth':
          'source .agent/repo=.this/role=any/skills/use.apikeys.sh && echo ok',
      });
      expect(() => check(contents, {} as any)).not.toThrow();
    });

    it('[#824] skips a test:auth that sources another file', () => {
      const contents = asPackageJson({ 'test:auth': 'echo ok' });
      expect(() => check(contents, {} as any)).toThrow();
    });

    it('[#824] skips a package.json without test:auth', () => {
      expect(() =>
        check(asPackageJson({ test: 'jest' }), {} as any),
      ).toThrow();
    });
  });

  describe('fix', () => {
    it('[#824] drops test:auth and keeps the other scripts', async () => {
      const contents = asPackageJson({
        'test:auth': 'source .agent/skills/use.apikeys.sh',
        test: 'jest',
      });
      const { contents: fixed } = await fix(contents, {} as any);
      const parsed = JSON.parse(fixed!);
      expect(parsed.scripts['test:auth']).toBeUndefined();
      expect(parsed.scripts.test).toEqual('jest');
    });
  });
});
