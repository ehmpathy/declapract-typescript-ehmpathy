import fs from 'fs/promises';
import path from 'node:path';

import { executeApply } from 'declapract';
import { genTempDir, given, then, useThen, when } from 'test-fns';

/**
 * .what = proves through the real apply pipeline that a package.json with an implicit `private`
 *         gains the value its signal reads, and never a blind `true` ([#814][#817])
 * .why = provision-github fails closed on repo visibility; the key must always be explicit, so the
 *        visibility a repo provisions with is the visibility its package.json declares. a public
 *        package that gets `true` cannot publish, and its repo flips private
 * .note = the apply is scoped to `provision-github`, so `projectPractices` shrinks to it and the
 *         `cicd-package` / `cicd-service` signals go dark here; those signals are proven by the unit
 *         tests of the declaration. this proves the `publishConfig.access` signal, and the no-signal
 *         case, where the fix must leave the file as is and the unknowable practice flags it
 * .teeth = let the fix write `true` for a public publishConfig and [case2] reddens
 */
jest.setTimeout(5 * 60 * 1000);

describe('provision-github implicit-package-privacy', () => {
  const genRepo = (input: { fixture: string; slug: string }) => {
    const tempDir = genTempDir({
      slug: input.slug,
      clone: `./src/practices/provision-github/.test/assets/${input.fixture}`,
      symlink: [{ at: 'declarations', to: 'src' }],
    });
    const read = () => fs.readFile(path.join(tempDir, 'package.json'), 'utf-8');
    const apply = () =>
      executeApply({
        config: path.join(tempDir, 'declapract.use.yml'),
        practice: 'provision-github',
        file: 'package.json',
      });
    return { read, apply };
  };

  given('[case1] a repo whose package.json omits private, with no signal', () => {
    const { read, apply } = genRepo({
      fixture: 'demo-repo-implicit-privacy',
      slug: 'declapract-provision-github-implicit-privacy',
    });

    when('[t0] the input, before any fix', () => {
      then('package.json has no private key', async () => {
        const before = await read();
        expect(JSON.parse(before)).not.toHaveProperty('private');
        expect(before).toMatchSnapshot('package.json — before');
      });
    });

    when('[t1] apply runs', () => {
      const scene = useThen('apply the declarations', async () => {
        const before = await read();
        await apply();
        return { before, after: await read() };
      });

      then('[#814][#817] the file is as it was: no blind private: true', () => {
        expect(JSON.parse(scene.after)).not.toHaveProperty('private');
        expect(scene.after).toEqual(scene.before);
      });
    });
  });

  given('[case2] a repo whose package.json omits private, and publishes with access public', () => {
    const { read, apply } = genRepo({
      fixture: 'demo-repo-public-publish-config',
      slug: 'declapract-provision-github-public-publish-config',
    });

    when('[t0] the input, before any fix', () => {
      then('package.json has no private key', async () => {
        const before = await read();
        expect(JSON.parse(before)).not.toHaveProperty('private');
        expect(before).toMatchSnapshot('package.json — before');
      });
    });

    when('[t1] apply runs', () => {
      useThen('apply the declarations', async () => apply());

      then('[#814][#817] package.json declares private: false, before version', async () => {
        const after = await read();
        const pkg = JSON.parse(after);
        expect(pkg.private).toEqual(false);
        const keys = Object.keys(pkg);
        expect(keys.indexOf('private')).toEqual(keys.indexOf('version') - 1);
        expect(pkg.scripts).toEqual({ build: 'tsc' });
        expect(after.endsWith('}\n')).toEqual(true);
        expect(after).toMatchSnapshot('package.json — after');
      });
    });

    when('[t2] apply runs a second time', () => {
      const scene = useThen('apply again', async () => {
        const before = await read();
        await apply();
        const after = await read();
        return { before, after };
      });

      then('package.json is a fixed point', () => {
        expect(scene.after).toEqual(scene.before);
      });
    });
  });
});
