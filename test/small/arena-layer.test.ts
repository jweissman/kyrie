import { describe, expect, spyOn, test } from 'bun:test';
import { ArenaLayers, type ArenaLayer } from '../../web/arenas/arena-layer';

// What is laid over an arena's picture (DR-692): each in its turn, and none of them able to stop the rest.
describe('the layers of an arena', () => {
  const on = { save: () => { kept++; }, restore: () => { kept--; } } as unknown as CanvasRenderingContext2D;
  let kept = 0;
  test('are told in order, and one that throws is left out from then on', () => {
    const quiet = spyOn(console, 'error').mockImplementation(() => undefined), told: string[] = [];
    const layer = (name: string, bad = false): ArenaLayer => ({ moving: bad, under: () => {
      told.push(name);
      if (bad) { throw new Error(name); }
    } });
    const all = new ArenaLayers([layer('light'), layer('water', true), layer('mist')]);
    expect(all.moving).toBe(true);
    for (let i = 0; i < 2; i++) { all.each(on, l => l.under?.(on, undefined as never)); }
    expect(told).toEqual(['light', 'water', 'mist', 'light', 'mist']);
    expect([all.moving, kept, quiet.mock.calls.length]).toEqual([false, 0, 1]);
    quiet.mockRestore();
  });
});
