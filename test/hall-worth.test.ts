import { describe, expect, test } from 'bun:test';
import { HallWorth } from '../scripts/survival/hall-worth';
import { HallLessons } from '../src/survival/hall-lessons';
import type { SpellId } from '../src/survival/hall-types';

// What each spell of the hall does in play has a floor (DR-749, OR-14412): it is counted over a seeded run in the crowd
// of the sixteenth level, and not only proved of the rule by itself. The whole table is hall-worth.ts's.
describe('what a spell does in play', () => {
  test('every spell that can stand in a slot has a floor', () => {
    expect(Object.keys(HallWorth.floors).sort()).toEqual(Object.keys(HallLessons.all).sort());
  });
  for (const spell of Object.keys(HallLessons.all) as SpellId[]) {
    test(`${spell} is not under its floor, and what is wanted of it besides is wanted yet`, async () => {
      // One that is cast a dozen times in two runs would be judged by a single miss: it is counted over six.
      const tells = (runs: number) => HallWorth.tells('late', spell, { runs, seconds: 20 }), two = await tells(2);
      const worth = two.cast < 24 ? await tells(6) : two, wants = HallWorth.wants[spell];
      expect(worth.cast).toBeGreaterThan(0);
      expect(HallWorth.under(worth, HallWorth.floors[spell])).toEqual([]);
      const done = Object.entries(wants ?? {}).filter(([end, n]) => !HallWorth.under(worth, { [end]: n }).length);
      expect(done).toEqual([]);
    }, 60_000);
  }
});
