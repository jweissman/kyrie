import { describe, expect, it } from 'bun:test';
import { Canon } from '../../src/canon/canon';
import { Challenge } from '../../src/world/challenge';
import { Parties } from '../../src/world/parties';
import { DeepCountries } from '../../src/world/deep/deep-country';
import world from '../../data/generation/scenes/orsino-world.json';
import { DeepLayouts } from '../../src/world/deep/deep-layout';
import { DeepPacing } from '../../src/world/deep/deep-pacing';
import { DeepPurposes, type DeepGroup, type DeepPurpose } from '../../src/world/deep/deep-purposes';

// The first dungeon's own country (DeepCountries; data/generation/deep/country.json): under a fen, the fells or the
// snow its first level holds the country's bands and leaders beside the deep's own, and the levels below the country's
// habitat's creatures beside the deep's; the forest's deep is the woods' as written. The hundred starts' drawn deep had
// led its first level with one of four kinds, one for each kind of deep, in every country. Proved on the deep's plans
// alone (DeepLayouts, DeepPacing), no world written: the first level of a dressed deep against the same deep undressed.
const keys = Array.from({ length: 24 }, (_, n) => `country:${n}`);
const plans = (purpose: DeepPurpose) => keys.map(key => DeepPacing.plan(purpose, DeepLayouts.make(purpose, 'ud', key), key));
const first = (plan: ReturnType<typeof DeepPacing.plan>) => plan.filter(c => c.room.level === 0);
const fights = (level: ReturnType<typeof DeepPacing.plan>) => level.filter(c => c.dwellers).length;
const kind = (g: DeepGroup) => g.species ?? `${g.ancestry}/${g.calling}`;
describe('the first dungeon\'s own country', () => {
  it('leaves the woods\' deep as written, and dresses the fen\'s, the fells\' and the snow\'s', () => {
    for (const art of DeepPurposes.order) {
      const purpose = DeepPurposes.of(art)!;
      expect(DeepCountries.dress(purpose, 'forest')).toBe(purpose);
      for (const terrain of ['marsh', 'mountain', 'frost']) {
        const dressed = DeepCountries.dress(purpose, terrain);
        expect(dressed.country?.terrain).toBe(terrain);
        expect(dressed.dwellerHabitats).toEqual(expect.arrayContaining([...purpose.dwellerHabitats!,
          ...DeepCountries.table.habitats[terrain]!]));
      }
    }
  });
  it('writes every band of a kind the canon has, no stronger than the deep\'s own first level', () => {
    const t = DeepCountries.table;
    for (const g of Object.values(t.dwellers).flat()) {
      expect([kind(g), !!(g.species ? Canon.creature(g.species) : g.ancestry)]).toEqual([kind(g), true]);
      if (g.species) { expect([kind(g), Challenge.of(g.species) * g.count <= 1.5]).toEqual([kind(g), true]); }
    }
    for (const g of Object.values(t.elites).flat()) {
      if (g.species) { expect([kind(g), Challenge.of(g.species) * g.count <= 0.5]).toEqual([kind(g), true]); }
    }
  });
  it('holds the country\'s bands and leaders on the first level, the level\'s other draws as they were', () => {
    for (const art of DeepPurposes.order) {
      const purpose = DeepPurposes.of(art)!, dressed = DeepCountries.dress(purpose, 'marsh');
      const was = plans(purpose).map(first), now = plans(dressed).map(first);
      const { dwellers: own, elites: leads } = DeepCountries.table;
      const written = [...purpose.dwellers, ...purpose.elites!].filter(r => r.depth === 0).flatMap(r => r.groups);
      let bands = 0, led = 0;
      now.forEach((level, n) => {
        const before = was[n]!;
        // Each room's trap, riddle, wonder and treasure as they were; as many fights, and no fewer leaders, each the
        // deep's own or the country's (a band that falls on whoever comes in may stand elsewhere: DeepPacing.secured).
        // The deep's one leader of the level holds its gate, so the country's stands where a band would (OR-11176);
        // and where a kind would have come twice, one of the habitat the level has nowhere else (OR-11178).
        expect(level.map(c => [c.room.id, c.trap?.key, c.riddle, c.wonder, c.treasure]))
          .toEqual(before.map(c => [c.room.id, c.trap?.key, c.riddle, c.wonder, c.treasure]));
        const leaders = (l: typeof level) => l.filter(c => c.dwellers?.elite).length;
        expect(fights(level)).toBe(fights(before));
        expect(leaders(level)).toBeGreaterThanOrEqual(leaders(before));
        for (const c of level.filter(x => x.dwellers)) {
          const { group, elite } = c.dwellers!, country = (elite ? leads : own).marsh!.includes(group);
          const same = level.filter(x => x.dwellers && Parties.kind(x.dwellers.group) === Parties.kind(group));
          expect([kind(group), written.includes(group) || country || same.length === 1]).toEqual([kind(group), true]);
          if (country) { if (elite) { led++; } else { bands++; } }
        }
      });
      expect([art, bands > 0, led > 0]).toEqual([art, true, true]);
    }
  });
  // A room is called the same in every world: drawn by its id alone, the same rooms had held the country's beast in all
  // of them and the rest in none.
  it('lets the country lead one room in one world and not in another', () => {
    const odds = DeepCountries.odds.elite;
    const snow = DeepCountries.dress(DeepPurposes.of('bone')!, 'frost'), tiger = DeepCountries.table.elites.frost![0]!;
    const own = { id: 'ud_barrow_chamber_dwellers', level: 3, elite: true, group: { ...tiger, species: 'rat' } };
    const led = keys.map(key => DeepCountries.band(own, snow, key).group).filter(g => g !== own.group);
    expect(led.length / keys.length).toBeGreaterThan(odds / 2);
    expect(led.length / keys.length).toBeLessThan((1 + odds) / 2);
    expect(new Set(led.map(kind)).size).toBeGreaterThan(1);
  });
  it('scales generated trap DC tiers with depth', () => {
    for (const purpose of DeepPurposes.order) {
      for (const plan of plans(DeepPurposes.of(purpose)!)) {
        for (const room of plan) {
          const trap = room.trap?.trap;
          if (!trap) { continue; }
          const tier = room.room.level <= 1 ? 'easy'
            : room.room.level <= 3 ? 'medium'
              : room.room.level <= 5 ? 'hard' : 'deadly';
          const dc = world.dungeon.trapDc[tier]!;
          expect(trap.dc).toEqual(dc);
        }
      }
    }
  });
  it('draws the country\'s habitat\'s creatures below the first level, and nothing of it in the woods', () => {
    // The mine's dwellers came in from caves alone; the fen's are the fen's.
    const purpose = DeepPurposes.of('deep')!, fen = new Set(['frog', 'dragonfly', 'curlew', 'boar', 'crocodile', 'eel']);
    const below = (p: DeepPurpose) => new Set(plans(p).flat().filter(c => c.room.level > 0 && c.dwellers)
      .flatMap(c => [c.dwellers!.group, c.dwellers!.beside?.group]).flatMap(g => g?.species ? [g.species] : []));
    expect([...below(DeepCountries.dress(purpose, 'marsh'))].some(s => fen.has(s))).toBe(true);
    expect([...below(DeepCountries.dress(purpose, 'forest'))].some(s => fen.has(s))).toBe(false);
  });
  // Who keeps the way down (OR-8901): the second level's leaders had been the deep's own two of that depth, or a party
  // of its creatures, in every start; under a country it holds the country's one time in two, each no heavier than
  // the deep's strongest of that level and than the leader it stands for, the level's other draws as they were.
  it('holds the country\'s leaders on the second level, no heavier, the level\'s other draws as they were', () => {
    const second = (plan: ReturnType<typeof DeepPacing.plan>) => plan.filter(c => c.room.level === 1);
    const most = Math.max(...DeepPurposes.order.flatMap(art => (DeepPurposes.of(art)!.elites ?? [])
      .filter(r => r.depth === 1).flatMap(r => r.groups.map(DeepCountries.weight))));
    for (const g of Object.values(DeepCountries.table.leaders).flat()) {
      expect([kind(g), !!Canon.creature(g.species!), DeepCountries.weight(g) <= most]).toEqual([kind(g), true, true]);
    }
    const met = new Set<string>();
    for (const art of DeepPurposes.order) {
      for (const terrain of ['marsh', 'mountain', 'frost']) {
        const purpose = DeepPurposes.of(art)!, dressed = DeepCountries.dress(purpose, terrain);
        const was = plans(purpose).map(second), now = plans(dressed).map(second);
        now.forEach((level, n) => {
          const before = was[n]!, weight = (c: (typeof level)[number]) => DeepCountries.weight(c.dwellers!.group)
            + (c.dwellers!.beside ? DeepCountries.weight(c.dwellers!.beside.group) : 0);
          expect(level.map(c => [c.room.id, c.trap?.key, c.riddle, c.wonder, c.treasure]))
            .toEqual(before.map(c => [c.room.id, c.trap?.key, c.riddle, c.wonder, c.treasure]));
          expect(fights(level)).toBe(fights(before));
          level.forEach(c => {
            // A leader the country's in place of the deep's, weighed against the level's own strongest.
            if (!c.dwellers?.elite || !DeepCountries.table.leaders[terrain]!.includes(c.dwellers.group)) { return; }
            met.add(`${terrain}:${kind(c.dwellers.group)}`);
            expect(weight(c)).toBeLessThanOrEqual(most);
          });
        });
      }
    }
    // Every country's leaders keep the way down somewhere, of more than one kind.
    for (const terrain of ['marsh', 'mountain', 'frost']) {
      expect([terrain, [...met].filter(m => m.startsWith(`${terrain}:`)).length > 1]).toEqual([terrain, true]);
    }
  });
});
