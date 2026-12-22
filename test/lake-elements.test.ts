import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { RegionElements, type Element } from '../src/world/region-elements';
import { RegionGeography } from '../src/world/region-geography';
import { RegionMeetings } from '../src/world/region-meetings';
import { RegionTracts } from '../src/world/region-tracts';
import { RegionChart } from '../src/world/region-chart';
import { StoryPeople } from '../src/world/story-people';
import { ModuleSource } from '../src/world/kyr-values';
import type { ElementTemplate } from '../src/world/element-template';
import { Terrain } from '../src/world/land/terrain';
import type { Region } from '../src/world/region-writer';

// What a country's lakes grow (OR-10375; the owner, 28 December: a lake, a fishing-hut, its fisher, a story of theirs),
// read from forty countries' drawings: each draw by the element's own id (OR-10361), each place reached, mapped, and
// no more stories than a start can carry. Properties of a pool of seeds, never one seed's names.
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
  static stories(region: Region, by?: ElementTemplate): Map<string, string> {
    const stories = RegionElements.stories(region, RegionElements.of(region, by), by);
    return new Map([...stories].map(([id, s]) => [id, s.name]));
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
}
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
    const stories = Lakes.seeds.flatMap(s => [...Lakes.stories(Lakes.region(s)).values()]);
    expect(stories.length).toBeLessThan(count('fisherman'));
    expect(new Set(stories)).toEqual(new Set(rows.map(s => s.name)));
  });
  it('is drawn by each element\'s own id: a kind, an option or a lake added moves nothing else', () => {
    // A jetty, written before the hut; and another kind of fisher.
    const hermit = text.split('\n').find(l => l.startsWith('  Person {e}'))!;
    const more = RegionElements.read(text.replace('>> spawns hut 70', '>> spawns jetty 60\n>> spawns hut 70')
      .replace('\n--- hut', '\n--- jetty\n  // A jetty.\n--- hut'));
    const other = RegionElements.read(`${text}\n--- fisherman hermit 1\n${hermit}\n>> storied 75\n`);
    let jetties = 0, hermits = 0;
    for (const s of Lakes.seeds) {
      const region = Lakes.region(s), was = RegionElements.of(region), said = was.map(e => Lakes.said(e));
      const grown = RegionElements.of(region, more), again = RegionElements.of(region, other);
      jetties += grown.filter(e => e.kind === 'jetty').length;
      hermits += again.filter(e => e.option.name === 'hermit').length;
      expect(grown.filter(e => e.kind !== 'jetty').map(e => Lakes.said(e))).toEqual(said);
      expect(Lakes.stories(region, more)).toEqual(Lakes.stories(region));
      expect(again.flatMap((e, i) => e.option.name === 'hermit' ? [] : [Lakes.said(e) === said[i]])).not.toContain(false);
      // One lake fewer: what the others grew, where they stand and who lives by them is as it was.
      const fewer = Lakes.without(region, 0), kept = RegionElements.of(fewer);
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
      expect(new Set(was.values()).size).toBe(was.size);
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
      const known = new Set(StoryPeople.country(region)), people = RegionElements.people(region, all);
      for (const e of all.filter(x => x.kind === 'hut')) {
        const town = region.settlements.filter(t => t.cell !== undefined)
          .sort((a, b) => Terrain.distance(land, a.cell!, e.cell) - Terrain.distance(land, b.cell!, e.cell))[0]!;
        const reached = Lakes.reached(region, `${town.id}_green`);
        expect([s, e.id, reached.has(e.id)]).toEqual([s, e.id, true]);
        expect(chart.places[e.id]).toBe(e.cell);
        expect(chart.signs[e.id]).toBe('camp');
      }
      expect([...people.values()].filter(p => known.has(p.name!))).toEqual([]);
      expect(new Set([...people.values()].map(p => p.name)).size).toBe(people.size);
    }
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
