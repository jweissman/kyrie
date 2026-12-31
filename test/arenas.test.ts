import { describe, expect, it } from 'bun:test';
import { Runs } from 'kyr-cartographer';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { GreatHall } from '../src/topology/arenas/great-hall';

// The places the survival game is fought in (OR-14116): nothing is painted here, and all that whoever plays in one is
// told is asked of the grids it is told by.
describe('an arena', () => {
  const keys = ['one', 'two', 'three', 'four', 'five', 'six'];
  it('is a hundred squares or more across, and every ground of it that would hold a body can be come to', () => {
    for (const key of keys) {
      const arena = GreatHall.of(key), sheet = ArenaSheets.of(arena);
      expect([key, ArenaSheets.wrong(arena)]).toEqual([key, []]);
      expect(sheet.wide).toBeGreaterThanOrEqual(100);
      expect(sheet.spawns.length).toBeGreaterThanOrEqual(8);
      expect(sheet.spawns.filter(s => s.wide).length * 2).toBeGreaterThanOrEqual(sheet.spawns.length);
      const [step, bolt] = [sheet.step, sheet.bolt].map(runs => Runs.laid(runs, sheet.wide * sheet.tall * sheet.fine ** 2));
      // Whatever stops a bolt stops a step, and something low stops a step alone.
      expect(bolt!.every((stopped, s) => !stopped || step![s] === 1)).toBe(true);
      expect(step!.some((stopped, s) => stopped && !bolt![s])).toBe(true);
    }
  });
  it('is the same for the same key, and is laid out in less than a second', () => {
    const from = performance.now(), sheet = ArenaSheets.of(GreatHall.of('one'));
    expect(performance.now() - from).toBeLessThan(1000);
    expect(ArenaSheets.of(GreatHall.of('one'))).toEqual(sheet);
    expect(new Set(keys.map(key => JSON.stringify(GreatHall.of(key).record))).size).toBeGreaterThan(2);
  });
});
