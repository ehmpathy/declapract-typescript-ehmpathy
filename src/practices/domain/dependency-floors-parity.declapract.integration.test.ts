import { readFileSync } from 'fs';
import { join } from 'path';
import { given, then, when } from 'test-fns';

import { DEPENDENCY_FLOORS } from './best-practice/package.json.declapract';

/**
 * .what = the floor a template value declares, e.g. `@declapract{check.minVersion('1.2.3')}` → `1.2.3`
 */
const asFloorFromTemplateValue = (input: { value: string }): string =>
  /check\.minVersion\('([^']+)'\)/.exec(input.value)?.[1] ?? input.value;

/**
 * .what = the floors the domain check enforces equal the floors its template declares
 * .why  = [#825] the custom check restates the template floors; a bump to one alone would
 *         let the check pass a version the template forbids, or flag one it allows
 */
describe('domain dependency floors', () => {
  given('[#825] the domain best-practice package.json template', () => {
    const template = JSON.parse(
      readFileSync(join(__dirname, 'best-practice/package.json'), 'utf-8'),
    ) as { dependencies: Record<string, string> };

    when('its minVersion floors are read', () => {
      const floorsDeclared: Record<string, string> = {};
      for (const [key, value] of Object.entries(template.dependencies))
        floorsDeclared[key] = asFloorFromTemplateValue({ value });

      then('the check enforces exactly the floors the template declares', () => {
        expect(DEPENDENCY_FLOORS).toEqual(floorsDeclared);
      });
    });
  });
});
