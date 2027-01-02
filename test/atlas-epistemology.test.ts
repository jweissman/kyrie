import { describe, expect, it } from 'bun:test';
import { AtlasCensus } from '../scripts/atlas-census';

// The acceptance question of the owner's commission (28 November): can the engine explain, for every coloured
// opportunity the player sees, why this particular character is justified in seeing it? The census's proving sequence
// (doc/history/reviews/atlas-epistemology-census-2026-11-28.md (archived: docs-archive-2026-12-28)): "A new life, at
// once" on s0, a careful player's first
// act through the village and up into the old woods to the fallen stones, every glance in strict mode (Grounds), which
// fails on any claim the company has no grounds for, or a question more specific than its grounds. Each indicator drawn
// on a row or a likeness carries its ground; the world map stays unearned throughout. The mends it holds: OR-2030 (the
// king-barrow asked by its own name), OR-2031 (the road's toll asked of a traveller unprompted), OR-2032 (the soldier
// asked about the old forts); and OR-2036, the followed aim's gold at every step on to the stair. The rules themselves,
// on the kernel: test/small/atlas-grounds.
describe('the Atlas\'s claims in the first act', () => {
  it('are each grounded in what the character perceives, was told, read or remembers, at every step', async () => {
    const w = await AtlasCensus.walk('strict');
    expect(w.steps).toBe(AtlasCensus.steps.length);
    expect(w.traced.filter(t => !t.ground).map(t => `${t.step} ${t.row} ${t.aspect}`)).toEqual([]);
    expect(w.unjustified).toEqual([]);
    expect(w.traced.length).toBeGreaterThan(40);
    // The compact opening keeps the world map unearned; every lens out from the start (OR-8629), and every tone the
    // diamond holds said with its ground (Rail.why, from the folded lenses' rows: Grounds.rail), none bare.
    expect(w.earned.filter(s => s === 'the_map')).toEqual([]);
    expect(w.diamond.flatMap(d => d.aspects.filter(a => !d.why?.some(y => y.aspect === a && y.source))
      .map(a => `${d.step} ${a}`))).toEqual([]);
    // OR-2036: from the aim followed (on the green), every step at a place has a row in its gold, toward the
    // stair, as far as the stair itself; in a talk, nothing need be.
    const followed = AtlasCensus.steps.indexOf('follow:origin__errand') + 1;
    expect(w.gold.filter(g => g.step >= followed && !g.talk && !g.rows.length).map(g => `${g.step} ${g.at}`)).toEqual([]);
  }, 180000);
  // Every reason a life made on s0 may be drawn to begin by (CreationFlow.circumstance: the owner, 30 November, the
  // opening varied), set out strictly: its first page claims nothing the life has no grounds for.
  it.each(['debt', 'wanderer', 'map', 'lost'])('are grounded on the first page of a life begun by %s', async origin => {
    const w = await AtlasCensus.walk('strict', [], origin);
    expect(w.traced.filter(t => !t.ground).map(t => `${t.step} ${t.row} ${t.aspect}`)).toEqual([]);
    expect(w.unjustified).toEqual([]);
  }, 60000);
});
