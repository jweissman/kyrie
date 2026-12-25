import { describe, expect, it } from 'bun:test';
import { DeepBelow } from '../../../src/world/deep/deep-below';
import { DeepLayouts, type DeepLayout } from '../../../src/world/deep/deep-layout';
import { DeepPacing, type DeepContent } from '../../../src/world/deep/deep-pacing';
import { DeepPurposes } from '../../../src/world/deep/deep-purposes';

// The Big Dungeon (the owner's play of 5 December: "There's not a clear 'dungeon' location that's obviously trouble,
// [with] 6+ floors of combat and caches and puzzles and traps"). The first deep goes down six floors or more: the
// makers' levels, the old dark, and two floors of the deep drawn per world from below.json's repertoire. A walk down
// its ways over a pool of eight seeds on every kind of deep (properties, never one world pinned): every floor is
// reached from the way in; every floor below the makers' holds
// its warden on a hoard rolled on Deem, a riddle casket, a trap forewarned by its sign, a camp no band keeps with a
// climb back up to the floor above, and at its way down a lead heard once its warden is fallen;
// danger rises floor by floor.
// The census below is held only to rise. No world is started: the site's generator alone, by its key.
const census = { floors: 6, guarded: 3, cached: 3, riddled: 3, trapped: 3, camps: 2, leads: 2, climbs: 2 };
const keys = ['s0', 's1', 's2', 's4', 's7', 'pufopude', 'talirawe', 'nuvabefu'].map(s => `bigdeep:${s}:deep`);
const walk = (layout: DeepLayout) => {
  const reached = new Set([layout.levels[0]!.rooms[0]!.id]);
  for (let grew = true; grew;) {
    grew = false;
    for (const l of layout.links) {
      for (const [a, b] of l.oneWay ? [[l.a, l.b]] : [[l.a, l.b], [l.b, l.a]]) {
        if (reached.has(a!) && !reached.has(b!)) { reached.add(b!); grew = true; }
      }
    }
  }
  return reached;
};
const drawn = DeepPurposes.order.flatMap(art => keys.map(key => {
  const purpose = DeepBelow.extend(DeepPurposes.of(art)!, key), layout = DeepLayouts.make(purpose, 'bd', key);
  return { art, key, purpose, layout, plan: DeepPacing.plan(purpose, layout, key),
    lines: DeepBelow.lines(purpose, layout, key).join('\n'), makers: DeepPurposes.of(art)!.levels.length };
}));
describe('World › The Big Dungeon under the old woods', () => {
  it('goes down six floors or more on every kind and seed, each reached from the way in, two floors drawn per seed', () => {
    for (const { layout } of drawn) {
      expect(layout.levels.length).toBeGreaterThanOrEqual(census.floors);
      const reached = walk(layout);
      for (const level of layout.levels) { expect(level.rooms.some(r => reached.has(r.id))).toBe(true); }
    }
    expect(new Set(drawn.map(d => d.layout.levels.slice(-2).map(l => l.id).join('/'))).size).toBeGreaterThanOrEqual(6);
  });
  it('keeps on every floor below the makers\' a warden on a hoard, a riddle, a forewarned trap, a camp and a lead', () => {
    for (const { layout, plan, lines, makers } of drawn) {
      const deep = layout.levels.slice(makers), on = (i: number) => plan.filter(c => c.room.level === i);
      const count = (f: (cs: DeepContent[], id: string) => boolean) => deep.filter(l => f(on(l.index), l.id)).length;
      const parts = {
        guarded: count((_, id) => new RegExp(`Person ${id}_warden "[^"]+" at ${id}_\\w+ \\{`).test(lines)),
        cached: count((_, id) => new RegExp(`Item ${id}_warden_carried0 .* at ${id}_hoard\\.`).test(lines)),
        riddled: count(cs => cs.some(c => c.riddle)), trapped: count(cs => cs.some(c => c.trap)),
        camps: count(cs => cs.some(c => /_camp$/.test(c.room.role) && !c.dwellers)),
        leads: count((_, id) => lines.includes(`Observe ${id}_lead at `)),
        // A climb from the camp up to the floor above, one level, as every way below ground goes (OR-9201: it had gone
        // straight to the foot of the makers' first stair).
        climbs: deep.filter(l => layout.links.some(k => k.oneWay && k.kind === 'climb'
          && l.rooms.some(r => r.id === k.a) && layout.levels[l.index - 1]!.rooms.some(r => r.id === k.b))).length,
      };
      for (const [part, least] of Object.entries(census)) {
        if (part !== 'floors') { expect(parts[part as keyof typeof parts]).toBeGreaterThanOrEqual(least); }
      }
    }
  });
  it('offers a detour for the ring against the dragon drawn below the works', () => {
    const kinds = new Set<string>();
    for (let n = 0; n < 64 && kinds.size < 5; n++) {
      const key = `ward-${n}`, purpose = DeepBelow.extend(DeepPurposes.of(DeepPurposes.order[0]!)!, key);
      const layout = DeepLayouts.make(purpose, 'bd', key), kept = DeepBelow.wardens(purpose, layout, key)[0]!;
      if (kept.warden.species !== 'dragon') { continue; }
      const lineage = kept.warden.variations![0]!, id = kept.id;
      const energy = { red_lineage: 'fire', white_lineage: 'cold', blue_lineage: 'lightning',
        black_lineage: 'acid', bronze_lineage: 'sonic' }[lineage];
      const pool = kept.level.rooms.find(r => r.role === 'pool')!;
      const entry = kept.level.rooms.find(r => r.role === 'fissure')!;
      const lines = DeepBelow.lines(purpose, layout, key).join('\n');
      expect(lines).toContain(`Observe ${id}_warning at ${entry.id} as sign when able(${id}) and at(${id}_ward, ${pool.id})`);
      expect(lines).toContain(`is ring_of_${energy}_resistance at ${pool.id}.`);
      const links = layout.links.filter(l => l.a !== kept.den.id && l.b !== kept.den.id);
      expect(walk({ ...layout, links }).has(pool.id)).toBe(true);
      kinds.add(lineage);
    }
    expect(kinds.size).toBe(5);
  });
  it('is more dangerous floor by floor below the makers\', each warden a level stronger than the one above', () => {
    for (const { layout, lines, makers } of drawn) {
      const ranks = layout.levels.slice(makers).map(l => Number(new RegExp(`Person ${l.id}_warden [^{]*\\{[^}]*Level (\\d+)\\.`)
        .exec(lines)?.[1]));
      expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
      expect(ranks.at(-1)!).toBeGreaterThan(ranks[0]!);
    }
  });
  it('is the same by the same key, and leaves the makers\' levels as they were', () => {
    for (const { art, key, layout } of drawn.slice(0, 4)) {
      const was = DeepLayouts.make(DeepBelow.extend(DeepPurposes.of(art)!), 'bd', key);
      expect(layout.levels.slice(0, was.levels.length)).toEqual(was.levels);
      expect(DeepLayouts.make(DeepBelow.extend(DeepPurposes.of(art)!, key), 'bd', key)).toEqual(layout);
    }
  });
});
