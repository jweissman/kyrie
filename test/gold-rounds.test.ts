import { describe, expect, it } from 'bun:test';
import { GoldRounds } from './support/gold-rounds';

// The gold never goes round, over many lives (OR-2430; the owner's play of 1 December, a softlock: "stuck in some
// infinite loop following the gold"). Twenty lives on s0 made as creation makes them, each followed by the page's leads
// alone for eighty moves: no two places between which the company is led back and forth more than twice with nothing
// happened between, and never a page that leads nothing without saying what stands (a frontier). A census held at
// zero: each lead reads one target from every place, or a frontier the page names (AimLeading.rest, Guarded.dreaded,
// AimLeading.ahead). About five minutes: CI's suite and the night's (test/lanes.json).
describe('the gold over twenty lives', () => {
  it('never goes round between two places, nor stops without a word', async () => {
    const found: string[] = [];
    for (let i = 0; i < 20; i++) {
      const r = await GoldRounds.walk(i, 80);
      found.push(...r.rounds.map(x => `${r.life}: ${x}`), ...r.stopped ? [`${r.life}: ${r.stopped}`] : []);
    }
    expect(found).toEqual([]);
  }, 900000);
});
