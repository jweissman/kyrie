import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Amounts } from '../../src/rules/amounts';

// A harm its adventure tells as a scare (a Sister's sting, a wetting, the ice going) does not kill most of the
// first-level company it falls on, whole (the authored dangers' survey, 28 December, scripts/authored-dangers.ts:
// each had felled 36 to 45 of a hundred, as the first level's bodies are now, with no blow to answer). Its listed
// harm is five at most. The harms told as deaths (Thrume's doors, the long fall) are left as they are.
const told: [string, string][] = [['half-the-hive/clock', 'sting'], ['the-grand-tour/whelm', 'drowning'],
  ['liberty-of-the-ice/thaw', 'ice_breaking'], ['dryfleet/return', 'the_return'], ['low-water/locks', 'culvert_flood']];
describe('a harm told as a scare', () => {
  for (const [file, name] of told) {
    it(`${name} is one a first-level body outlives`, () => {
      const kyr = readFileSync(new URL(`../../data/adventures/${file}.kyr`, import.meta.url), 'utf8');
      const dice = new RegExp(`Hazard ${name} [^\\n]*Deal \\(([^)]+)\\)`).exec(kyr)?.[1];
      expect(dice).toBeTruthy();
      expect(Amounts.listed(dice!, { level: 1, company: 1 })).toBeLessThanOrEqual(5);
    });
  }
});
