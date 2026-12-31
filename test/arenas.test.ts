import { describe, expect, it } from 'bun:test';
import { Runs } from 'kyr-cartographer';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { Arenas } from '../src/topology/arenas/arenas';

// The places the survival game is fought in (OR-14116): nothing is painted here, and all that whoever plays in one is
// told is asked of the grids it is told by.
describe.each([...Arenas.kinds])('the arena %s', kind => {
  const keys = ['one', 'two', 'three'];
  it('is some eighty squares or more across, and every ground of it that would hold a body can be come to', () => {
    for (const key of keys) {
      const arena = Arenas.of(kind, key), sheet = ArenaSheets.of(arena);
      expect([key, ArenaSheets.wrong(arena)]).toEqual([key, []]);
      expect([sheet.wide >= 80, sheet.spawns.length >= 8]).toEqual([true, true]);
      expect(sheet.spawns.filter(s => s.wide).length * 2).toBeGreaterThanOrEqual(sheet.spawns.length);
      const all = sheet.wide * sheet.tall * sheet.fine ** 2;
      const [step, bolt] = [sheet.step, sheet.bolt].map(runs => Runs.laid(runs, all));
      // Something stops a step, and lets a bolt over it.
      expect(step!.some((stopped, s) => stopped && !bolt![s])).toBe(true);
    }
  });
  it('is the same for the same key, and is laid out in less than a second', () => {
    const from = performance.now(), sheet = ArenaSheets.of(Arenas.of(kind, 'one'));
    expect(performance.now() - from).toBeLessThan(1000);
    expect(ArenaSheets.of(Arenas.of(kind, 'one'))).toEqual(sheet);
    expect(new Set(keys.map(key => JSON.stringify(Arenas.of(kind, key).record))).size).toBeGreaterThan(1);
  });
  it('says in a line what it asks of whoever fights there', () => {
    const { asks, name } = Arenas.of(kind, 'one');
    expect([asks.length > 20 && asks.length < 160, name.length > 0]).toEqual([true, true]);
  });
});
