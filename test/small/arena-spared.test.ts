import { describe, expect, test } from 'bun:test';
import { ArenaSpared } from '../../web/arenas/arena-spared';
import { HallLedger } from '../../web/effects/hall-ledger';

// Effects give way one at a time where a screen does not keep up with them, and come back (OR-14214): never for a
// machine that is late now and then, and never the floor or whoever stands there.
describe('what an arena does without', () => {
  const second = (spared: ArenaSpared, seconds: number, gap: (i: number) => number, of = 2): number => {
    for (let i = 0; i < seconds * 60; i++) { spared.drawn(gap(i), of); }
    return spared.gone;
  };
  const even = () => 16.7, slow = () => 33.3, hiccups = (i: number) => i % 8 ? 16.7 : 50;
  test('is nothing while frames are in time, or one in eight is late, or the page was away', () => {
    const spared = new ArenaSpared();
    expect([even, hiccups, (i: number) => i % 2 ? 16.7 : 900].map(gap => second(spared, 20, gap))).toEqual([0, 0, 0]);
  });
  test('is one more for as long as half the frames are late, and each comes back after a while, or when asked', () => {
    const spared = new ArenaSpared(), half = (i: number) => i % 2 ? 16.7 : 33.3;
    expect([second(spared, 4, even), second(spared, 4, half), second(spared, 4, half)]).toEqual([0, 1, 2]);
    expect([second(spared, 20, even), second(spared, 12, even)]).toEqual([2, 1]);
    spared.again();
    expect(spared.gone).toBe(0);
  });
  test('is longer in coming back where it came back too soon', () => {
    const spared = new ArenaSpared(), half = (i: number) => i % 2 ? 16.7 : 33.3;
    second(spared, 4, even); second(spared, 4, half);
    expect([second(spared, 30, even), second(spared, 4, half)]).toEqual([0, 1]);
    expect([second(spared, 32, even), second(spared, 30, even)]).toEqual([1, 0]);
  });
  test('is nothing on a slower screen, once that is seen to be its own rate', () => {
    const spared = new ArenaSpared();
    second(spared, 4, even);
    expect(second(spared, 12, slow)).toBe(0);
    expect(second(spared, 60, slow)).toBe(0);
  });
  test('is named in the ledger, in its order, and is never the floor, its light or anybody there', () => {
    expect(HallLedger.gives).toEqual(['mist', 'smoke']);
    expect(Object.keys(HallLedger.parts).filter(p => HallLedger.gone(p, 1))).toEqual(['mist']);
  });
  test('has whoever stands there, what stands there and spells each timed as itself, and never as rings', () => {
    const drawn = ['people', 'loose', 'flame', 'nova'].map(kind => HallLedger.drawn(kind));
    expect(drawn).toEqual(['people', 'things', 'spells', 'spells']);
    expect(drawn.filter(part => !HallLedger.parts[part])).toEqual([]);
  });
});
