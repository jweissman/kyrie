import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { RegionElements, type Element } from '../src/world/region-elements';
import { RegionGeography } from '../src/world/region-geography';
import { RegionMeetings } from '../src/world/region-meetings';
import { RegionTracts } from '../src/world/region-tracts';
import { RegionChart } from '../src/world/region-chart';
import { ReferenceSettlement } from '../src/world/reference-settlement';
import { StoryPeople } from '../src/world/story-people';
import { ModuleSource } from '../src/world/kyr-values';
import type { ElementTemplate } from '../src/world/element-template';
import { Terrain } from '../src/world/land/terrain';
import type { Region } from '../src/world/region-writer';

// What a country's lakes grow (OR-10375; the owner, 28 December: a lake, a fishing-hut, its fisher, a story of theirs),
// read from forty countries' drawings: each draw by the element's own id (OR-10361), each place reached, mapped, and
// no more stories than a start can carry. Properties of a pool of seeds, never one seed's names. And what every chain
// of the land's holds to (OR-10482), whichever chains the file has: another added there is held with them, and nothing
// here is written for it.
class Lakes {
  // Forty, and one with an islet between two lakes, which no way comes to.
  static readonly seeds = [...Array.from({ length: 40 }, (_, i) => `lake${i}`), 'lake242'];
  private static readonly drawn = new Map<string, Region>();
  static region(seed: string): Region {
    const had = this.drawn.get(seed) ?? WorldAssembler.region(seed, [0, 0]);
    this.drawn.set(seed, had);
    return had;
  }
  static said(e: Element): string { return `${e.id}:${e.option.name}@${e.cell}`; }
  // What the land grows, but for the one small story by the first town, which is drawn last, of what nobody else has.
  static land(region: Region, by?: ElementTemplate): Element[] {
    return RegionElements.of(region, by).filter(e => !e.home);
  }
  static stories(region: Region, by?: ElementTemplate): Map<string, string> {
    const stories = RegionElements.stories(region, RegionElements.of(region, by), by);
    return new Map([...stories].filter(([id]) => !id.startsWith('home_')).map(([id, s]) => [id, s.name]));
  }
  static without(region: Region, lake: number): Region {
    const atlas = RegionGeography.atlas(region);
    return { ...region, atlas: { ...atlas, lakes: atlas.lakes.filter((_, i) => i !== lake) } };
  }
  // Every place reached from a place by the country's own ways across it and those its elements wrote.
  static reached(region: Region, from: string): Set<string> {
    const ways = new Map<string, string[]>(),
      kyr = ModuleSource.text([...RegionTracts.lines(region), ...RegionElements.lines(region)]).join('\n');
    for (const [, a, b] of kyr.matchAll(/Passage \w+ "[^"]*" is \w+ between (\w+) and (\w+)/g)) {
      ways.set(a!, [...ways.get(a!) ?? [], b!]); ways.set(b!, [...ways.get(b!) ?? [], a!]);
    }
    const seen = new Set([from]);
    for (const p of seen) { for (const next of ways.get(p) ?? []) { seen.add(next); } }
    return seen;
  }
  // The chains of the file, each by its root, and the file without one: its groups, but those only that root grows.
  static readonly roots = RegionElements.template.roots().map(r => r.kind);
  static kinds(root: string): Set<string> {
    const kinds = new Set([root]);
    for (const k of kinds) {
      for (const { kind } of RegionElements.template.of(k).flatMap(o => o.spawns)) { kinds.add(kind); }
    }
    return kinds;
  }
  static unrooted(root: string): ElementTemplate {
    const others = new Set(this.roots.filter(r => r !== root).flatMap(r => [...this.kinds(r)]));
    return RegionElements.read(text.split(/^(?=--- )/m).filter((group, i) => !i
      || others.has(/^--- (\w+?)(?:_story)?\b/.exec(group)![1]!)).join(''));
  }
  // Everything a country has of the chains but one, as its files say it.
  static whole(region: Region, but: string, by = RegionElements.template) {
    const all = RegionElements.of(region, by), stories = RegionElements.stories(region, all, by);
    const people = RegionElements.people(region, all), kept = all.filter(e => e.root !== but && !e.home);
    return { elements: kept.map(e => [Lakes.said(e), e.values, stories.get(e.id)?.name, people.get(e.id)] as const),
      seen: RegionElements.views(region, by).flat().filter(s => kept.some(e => e.id === s.room)) };
  }
  // What a country had, each who yielded a name to somebody of the chain taken out having it back, and no other name
  // moved: a name is one person's in a country, and of two who would have it the later written yields.
  static named(region: Region, gone: string, was: Whole, now: Whole): Whole {
    const all = RegionElements.of(region), people = RegionElements.people(region, all);
    const free = new Set(all.filter(e => e.root === gone).flatMap(e => people.get(e.id)?.name ?? []));
    return { ...was, elements: was.elements.map((e, i) => {
      const [had, has] = [e[3], now.elements[i]?.[3]];
      if (!had || !has || had.name === has.name || !free.has(has.name)) { return e; }
      free.add(had.name);
      return [e[0], e[1], e[2], { ...had, name: has.name }] as typeof e;
    }) };
  }
}
type Whole = ReturnType<typeof Lakes.whole>;
const text = await Bun.file('data/generation/wild/chains.kyrt').text();
const rows = RegionElements.template.stories('fisherman');

describe('what a country\'s lakes grow', () => {
  it('differs from lake to lake: some with a hut, some of those with a fisher, some of those with a story', () => {
    const all = Lakes.seeds.flatMap(s => RegionElements.of(Lakes.region(s)));
    const count = (kind: string) => all.filter(e => e.kind === kind).length;
    expect(count('hut')).toBeGreaterThan(0);
    expect(count('hut')).toBeLessThan(count('lake'));
    expect(count('fisherman')).toBeGreaterThan(0);
    expect(count('fisherman')).toBeLessThan(count('hut'));
    const stories = Lakes.seeds.flatMap(s => [...Lakes.stories(Lakes.region(s))])
      .flatMap(([id, name]) => id.endsWith('_fisherman') ? [name] : []);
    expect(stories.length).toBeLessThan(count('fisherman'));
    expect(new Set(stories)).toEqual(new Set(rows.map(s => s.name)));
  }, 20000);
  it('is drawn by each element\'s own id: a kind, an option or a lake added moves nothing else', () => {
    // A jetty, written before the hut; and another kind of fisher.
    const hermit = text.split('\n').find(l => l.startsWith('  Person {e}'))!;
    const more = RegionElements.read(text.replace('>> spawns hut 70', '>> spawns jetty 60\n>> spawns hut 70')
      .replace('\n--- hut', '\n--- jetty\n  // A jetty.\n--- hut'));
    const other = RegionElements.read(`${text}\n--- fisherman hermit 1\n${hermit}\n>> storied 75\n`);
    let jetties = 0, hermits = 0;
    for (const s of Lakes.seeds) {
      const region = Lakes.region(s), was = Lakes.land(region), said = was.map(e => Lakes.said(e));
      const grown = Lakes.land(region, more), again = Lakes.land(region, other);
      jetties += grown.filter(e => e.kind === 'jetty').length;
      hermits += again.filter(e => e.option.name === 'hermit').length;
      expect(grown.filter(e => e.kind !== 'jetty').map(e => Lakes.said(e))).toEqual(said);
      expect(Lakes.stories(region, more)).toEqual(Lakes.stories(region));
      expect(again.flatMap((e, i) => e.option.name === 'hermit' ? [] : [Lakes.said(e) === said[i]])).not.toContain(false);
      // One lake fewer: what the others grew, where they stand and who lives by them is as it was.
      const fewer = Lakes.without(region, 0), kept = Lakes.land(fewer);
      expect(kept.map(e => Lakes.said(e))).toEqual(said.filter(x => kept.some(e => x.startsWith(`${e.id}:`))));
      expect(kept.length).toBeLessThan(was.length + 1);
    }
    expect(jetties).toBeGreaterThan(0);
    expect(hermits).toBeGreaterThan(0);
  });
  it('gives a story added only to those who take it, or whom it leaves another', () => {
    const more = RegionElements.read(`${text}\n--- fisherman_story eels\n${
      '  Stage {e}_eels "the eels" of lent-lamp at {hut} { keeper bound to {e}. water bound to {lakeside}. }'}\n`);
    let taken = 0;
    for (const s of Lakes.seeds) {
      const region = Lakes.region(s), was = Lakes.stories(region), now = Lakes.stories(region, more);
      expect([...now.keys()].sort()).toEqual([...was.keys()].sort());
      const eels = [...now.values()].filter(x => x === 'eels').length;
      taken += eels;
      // None moves where nobody took it.
      if (!eels) { expect(now).toEqual(was); }
      // And none is met twice in a country.
      const told = [...RegionElements.stories(region).values()];
      expect(new Set(told).size).toBe(told.length);
    }
    expect(taken).toBeGreaterThan(0);
  });
  it('moves nothing the country drew before it: its meetings stand where they stood', () => {
    for (const s of Lakes.seeds.slice(0, 8)) {
      const region = Lakes.region(s), dry = { ...region, atlas: { ...RegionGeography.atlas(region), lakes: [] } };
      expect(RegionMeetings.meetings(region).map(m => `${m.cell}:${m.section.option}`))
        .toEqual(RegionMeetings.meetings(dry).map(m => `${m.cell}:${m.section.option}`));
      expect(RegionTracts.built(dry)).toEqual(RegionTracts.built(region));
    }
  });
  it('is reached from the nearest town by the country\'s ways, on the map as itself, its people named as nobody else', () => {
    for (const s of Lakes.seeds) {
      const region = Lakes.region(s), all = RegionElements.of(region), land = RegionGeography.atlas(region).land;
      const chart = RegionChart.of(region, RegionGeography.roads(region)) as { places: Record<string, number>;
        signs: Record<string, string> };
      const ways = new Map<string, Set<string>>();
      const known = new Set(StoryPeople.country(region)), people = RegionElements.people(region, all);
      // (The first town's own has its track shown to whoever is told of it, and is on no map: the next scenario.)
      for (const e of all.filter(x => x.option.is === 'place' && !x.home)) {
        const town = region.settlements.filter(t => t.cell !== undefined)
          .sort((a, b) => Terrain.distance(land, a.cell!, e.cell) - Terrain.distance(land, b.cell!, e.cell))[0]!;
        const reached = ways.get(town.id) ?? Lakes.reached(region, ReferenceSettlement.gate(region, town));
        ways.set(town.id, reached);
        expect([s, e.id, reached.has(e.id)]).toEqual([s, e.id, true]);
        expect([chart.places[e.id], chart.signs[e.id]]).toEqual(e.option.sign ? [e.cell, e.option.sign] : []);
      }
      expect([...people.values()].filter(p => known.has(p.name!))).toEqual([]);
      expect(new Set([...people.values()].map(p => p.name)).size).toBe(people.size);
    }
  }, 20000);
  // Heard in the town (OR-8127): a story within a day's walk of a town is brought up there by one of its people
  // (OR-11113), who is told how it ended; one with no town so near is nobody's news, and the first town hears of none
  // but its own.
  it('is heard of in the nearest town, by one of its people and nowhere else, and not where no town is near', () => {
    let heard = 0, unheard = 0;
    for (const s of Lakes.seeds) {
      const region = Lakes.region(s), all = RegionElements.of(region), land = RegionGeography.atlas(region).land;
      const kyr = ModuleSource.text(RegionElements.lines(region)).join('\n');
      for (const id of Lakes.stories(region).keys()) {
        const { cell } = all.find(e => e.id === id)!;
        const far = (t: { cell?: number }) => Terrain.distance(land, t.cell!, cell);
        const [near] = ReferenceSettlement.others(region).filter(t => t.cell !== undefined)
          .sort((a, b) => far(a) - far(b));
        const who = new RegExp(`bringsUp\\((s\\d+)_\\w+, ${id}_told\\)`).exec(kyr)?.[1];
        const told = new RegExp(`Stage ${id}_\\w+ [^}]*near bound to (s\\d+)_`).exec(kyr)?.[1];
        const town = far(near!) <= RegionElements.heard ? near!.id : undefined;
        expect([s, id, who, told, kyr.includes(`${id}_told`)]).toEqual([s, id, town, town, !!town]);
        if (town) { heard++; } else { unheard++; }
      }
    }
    expect([heard > unheard, unheard > 0]).toEqual([true, true]);
  });
  // The first town's own (OR-11113): one small story in its hex, off the edge of its wild by a track shown to whoever
  // has been told, brought up by one of its people; on no map, and of nothing else the country tells. And one of each
  // root that always has one there (OR-13978), the same way.
  it('has one by the reference game\'s town, of a story nobody else in the country has, by a track from its wild', () => {
    const kinds = new Set<string>();
    for (const s of Lakes.seeds) {
      const region = Lakes.region(s), own = RegionElements.of(region).filter(e => e.home);
      const town = ReferenceSettlement.of(region);
      if (!town) { expect([s, own]).toEqual([s, []]); continue; }
      const stories = RegionElements.stories(region), told = own.filter(e => stories.has(e.id));
      const kyr = ModuleSource.text(RegionElements.lines(region)).join('\n');
      const always = RegionElements.template.roots().filter(r => r.stands.always).map(r => r.kind);
      expect([s, told.map(e => e.root).slice(1)]).toEqual([s, always]);
      expect(always).not.toContain(told[0]!.root);
      for (const { id, root } of told) {
        const story = stories.get(id)!;
        expect([...stories.values()].filter(x => x === story).length).toBe(1);
        expect(kyr).toMatch(new RegExp(`bringsUp\\(${town.id}_\\w+, ${id}_told\\)`));
        const door = own.find(e => e.root === root && e.option.is === 'place')!;
        expect(kyr).toContain(`Passage ${door.id}_track`);
      }
      expect(RegionElements.views(region).flat().some(v => own.some(e => e.id === v.room))).toBe(false);
      kinds.add(stories.get(told[0]!.id)!.name);
    }
    expect(kinds.size).toBeGreaterThan(4);
  });
  it('asks a start for no more stories than it can carry', () => {
    const most = Math.max(...Lakes.seeds.map(s => Lakes.stories(Lakes.region(s)).size));
    expect(most).toBeLessThanOrEqual(RegionElements.most);
    // Of a country of forty lakes, as many as may be, the same whichever others are there.
    const region = Lakes.region(Lakes.seeds[0]!), atlas = RegionGeography.atlas(region);
    const lakes = atlas.land.cover.flatMap((c, i) => c === 'sea' || c === 'lake' ? [] : [i]).filter((_, i) => i % 5 === 0)
      .slice(0, 40).map(c => ({ ...atlas.lakes[0]!, cells: [c] }));
    const wet = { ...region, atlas: { ...atlas, lakes } };
    const all = RegionElements.of(wet);
    expect(all.filter(e => e.kind === 'fisherman').length).toBeGreaterThan(RegionElements.most);
    // None told twice, however many could have one; and with twenty more to tell, no more than may be.
    expect([...RegionElements.stories(wet, all).values()].filter(r => r.kind === 'fisherman').length).toBe(rows.length);
    const more = RegionElements.read(text + Array.from({ length: 20 }, (_, i) => `--- fisherman_story more${i}\n${
      `  Stage {e}_more${i} "more" of lent-lamp at {hut} { keeper bound to {e}. water bound to {lakeside}. }`}\n`).join(''));
    expect(RegionElements.stories(wet, RegionElements.of(wet, more), more).size).toBe(RegionElements.most);
  });
});

describe('the chains the land grows', () => {
  it('are each on the land in some countries of the pool and not in others, and each of its kinds is met', () => {
    expect(Lakes.roots.length).toBeGreaterThan(1);
    for (const root of Lakes.roots) {
      const met = Lakes.seeds.map(s => Lakes.land(Lakes.region(s)).filter(e => e.root === root));
      const { on, odds } = RegionElements.template.roots().find(r => r.kind === root)!.stands;
      expect([root, met.filter(m => m.length).length > 5]).toEqual([root, true]);
      if (odds < 100) { expect([root, met.some(m => !m.length)]).toEqual([root, true]); }
      expect([root, new Set(met.flat().map(e => e.kind))]).toEqual([root, Lakes.kinds(root)]);
      // Each story of its kinds is somebody's, and none is met twice in a country.
      const told = Lakes.seeds.map(s => [...RegionElements.stories(Lakes.region(s))].map(([, r]) => r)
        .filter(r => Lakes.kinds(root).has(r.kind)));
      const stories = [...Lakes.kinds(root)].flatMap(k => RegionElements.template.stories(k));
      expect(new Set(told.flat())).toEqual(new Set(stories));
      expect(told.every(t => new Set(t).size === t.length)).toBe(true);
      // It stands on the ground it says.
      if (on === 'river') {
        for (const [i, m] of met.entries()) {
          const cells = new Set(RegionGeography.atlas(Lakes.region(Lakes.seeds[i]!)).rivers.flatMap(r => r.cells));
          expect(m.every(e => cells.has(e.cell))).toBe(true);
        }
      }
    }
  });
  it('are added to by writing one, on another ground, with nothing else touched', () => {
    const more = RegionElements.read(`${text}--- fold
  Place {e} "the stone fold on {moor}" is room within {within} outdoors.
>> stands heath 60 moor
>> spawns shepherd 90
>> sign ruin
>> afar a ring of stone
--- shepherd
  Person {e} "{name}" at {fold} { Role "a shepherd". Ancestry {folk}. Background laborer. Peaceable. Pronouns {he}. Manner stoic. }
>> storied 100
--- shepherd_story dish
  Stage {e}_dish "a dish" of toll-dish at {fold} { keeper bound to {e}. }
`);
    let folds = 0, told = 0;
    for (const s of Lakes.seeds) {
      const region = Lakes.region(s), all = RegionElements.of(region, more), own = all.filter(e => e.root === 'fold');
      expect([s, Lakes.whole(region, 'fold', more)]).toEqual([s, Lakes.whole(region, 'fold')]);
      const heaths = RegionGeography.atlas(region).zones.filter(z => z.wild === 'heath');
      const kyr = ModuleSource.text(RegionElements.lines(region, more)).join('\n');
      for (const e of own.filter(x => x.kind === 'fold')) {
        const on = heaths.find(z => z.cells.includes(e.cell))!;
        expect(kyr).toContain(`Place ${e.id} "the stone fold on ${on.naming.name}" is room within ${on.id} outdoors.`);
        expect(RegionElements.views(region, more).at(-1)).toContainEqual({ id: e.id, room: e.id, cell: e.cell,
          afar: 'a ring of stone' });
        folds++;
      }
      told += [...RegionElements.stories(region, all, more).keys()].filter(id => id.endsWith('_shepherd')).length;
    }
    expect([folds > 5, told > 3]).toEqual([true, true]);
  });
  it('move nothing of one another\'s: with any one taken out, the rest stand and are told and seen as they were', () => {
    let named = 0;
    for (const root of Lakes.roots) {
      const without = Lakes.unrooted(root);
      expect(without.roots().map(r => r.kind)).toEqual(Lakes.roots.filter(r => r !== root));
      for (const s of Lakes.seeds) {
        const region = Lakes.region(s);
        const now = Lakes.whole(region, root, without), was = Lakes.whole(region, root);
        // The last written moves nothing at all: nobody yields a name to it.
        if (root === Lakes.roots.at(-1)) { expect([s, was]).toEqual([s, now]); }
        expect([s, Lakes.named(region, root, was, now)]).toEqual([s, now]);
        named += Number(!Bun.deepEquals(was, now));
      }
    }
    // Few of them: two in a country seldom want one name.
    expect(named).toBeLessThan(Lakes.roots.length * Lakes.seeds.length / 20);
  });
});
