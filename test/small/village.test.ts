import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { RegionRecruits } from '../../src/world/region-recruits';
import { RegionWriter } from '../../src/world/region-writer';
import { TownHires } from '../../src/world/town-hires';
import { Village } from '../../src/world/village';
import { VillageFolk } from '../../src/world/village-folk';
import { WorldAssembler } from '../../src/world/world-assembler';

// The village a life begins in is small, and stays small (DR-510, OR-13288): its places and its people are counted, in
// a country of each terrain it is written for. The first town was built as small once, and grew to twenty-five people
// in twenty places, because nothing counted them. A place or a person more fails here: one out before one in.
const seeds = ['talirawe', 'pufopude', 'fowigono', 'nuvabefu', 's0'];
// A country is written once, about a second each, and read by every behaviour here.
const kept = new Map<string, ReturnType<typeof write>>();
const written = (seed: string) => kept.get(seed) ?? kept.set(seed, write(seed)).get(seed)!;
const write = (seed: string) => {
  const region = WorldAssembler.region(seed, [0, 0]), s = region.settlements[0]!, t = s.id;
  const text = RegionWriter.source(region, { size: 1, contacts: [] }, {}, CanonVocabulary.context());
  const all = (re: string) => [...text.matchAll(new RegExp(re, 'gm'))].map(m => m.slice(1));
  return { region, s, t, text, all };
};
describe('the village a life begins in', () => {
  it('has six places to stand in, and nine people about at any hour at most, two to a place', () => {
    for (const seed of seeds) {
      const { region, s, t, all } = written(seed);
      const places = all(`^\\s*Place ${t}_(\\w+) .* is room within ${t}(?: outdoors)?\\.$`).map(([p]) => p!);
      expect([seed, places.filter(p => !['room', 'approach'].includes(p)).sort()])
        .toEqual([seed, Village.places.filter(p => p !== 'wood_edge').sort()]);
      const stand = Village.places.map(p => `${t}_${p}`), hands = VillageFolk.of(region, s);
      const keepers = all(`^\\s*Person (${t}_\\w+) .* at (${t}_\\w+) \\{`).filter(([who, at]) => stand.includes(at!)
        && !who!.includes('_hire_'));
      for (const hours of VillageFolk.hours.keys()) {
        const about = [...keepers.map(([, at]) => at!), ...hands.filter(h => h.hours === hours).map(h => h.at)];
        expect([seed, hours, about.length <= 9]).toEqual([seed, hours, true]);
        const crowded = stand.filter(p => about.filter(a => a === p).length > 2);
        expect([seed, hours, crowded]).toEqual([seed, hours, []]);
      }
    }
  });
  it('has each basic calling for hire in every part of the day, as somebody else each time', () => {
    const { region, s } = written('talirawe'), hands = VillageFolk.of(region, s);
    for (const hours of VillageFolk.hours.keys()) {
      expect(hands.filter(h => h.hours === hours).map(h => h.calling).sort()).toEqual([...VillageFolk.callings].sort());
    }
    // Two at least of the four about at any hour will come that day, for no more than a new life has (OR-13291).
    for (const seed of seeds) {
      const all = VillageFolk.of(written(seed).region, written(seed).s);
      const today = all.filter(h => VillageFolk.today(h.section)).map(h => h.hours);
      const few = [...VillageFolk.hours.keys()].filter(n => today.filter(h => h === n).length < 2);
      expect([seed, few]).toEqual([seed, []]);
    }
    expect(new Set(hands.map(h => h.name)).size).toBe(12);
    expect(new Set(hands.map(h => h.section.option)).size).toBe(12);
  });
  // A life of one in talirawe had not loaded: the smithy, where the smith's hand was told of, was no place the country
  // names to another module (DR-510).
  it('names each of its places to the module that tells one who comes alone who would come along, wherever they are', () => {
    for (const seed of seeds) {
      const { region, s, t } = written(seed), alone = { size: 1, contacts: [] };
      const calling = RegionRecruits.calling(s, region);
      const { country, comers } = RegionWriter.manifests(region, { company: alone, taken: {} });
      const named = { ...country.exports, ...comers!.exports }, other = TownHires.other(region, s);
      expect([seed, !!other]).toEqual([seed, true]);
      for (const place of Village.places) {
        const another = { ...other!, at: `${t}_${place}` };
        const { imports } = RegionRecruits.arrival(region, { ...alone, calling, another })!;
        expect(imports.whereabouts).toBe(`region.${t}_${place}`);
        expect([seed, place, Object.values(imports).filter(i => !named[i.replace('region.', '')])]).toEqual([seed, place, []]);
      }
    }
  });
  // The green had had roads, the open country and ways into the wild among its rows: eleven ways in one question, four
  // presses to the road out (28 December, DR-510, OR-13419).
  it('is left by its gate, past the trader: no way of its green goes out of the village', () => {
    for (const seed of seeds) {
      const { region, s, t, all } = written(seed), ways = all('^\\s*Passage (\\S+) .* between (\\w+) and (\\w+)\\b');
      const from = (place: string) => ways.filter(w => w.slice(1).includes(place))
        .map(([, a, b]) => a === place ? b! : a!).filter(far => !far.startsWith(`${t}_`));
      expect([seed, from(`${t}_green`)]).toEqual([seed, []]);
      expect([seed, from(ReferenceSettlement.gate(region, s)).length > 2]).toEqual([seed, true]);
      // The country's town keeps its roads at its heart.
      const town = Village.town(region)!, roads = ways.filter(([way]) => way!.startsWith('road_'));
      expect([seed, roads.some(w => w.slice(1).includes(`${town.id}_green`))]).toEqual([seed, true]);
    }
  });
  it('has the way down under its church, which goes on into the deep', () => {
    for (const seed of seeds) {
      const { t, text } = written(seed);
      expect(text).toContain(`between ${t}_shrine and ${t}_crypt.`);
      expect(text).toContain(`between ${t}_crypt_vault and ${t}_ud taking 5 minutes.`);
      expect(text).toMatch(new RegExp(`Item ${t}_crypt_prize .* at ${t}_crypt_vault\\.`));
    }
  });
  // "'The oldest of these are cut backwards,' she says", with the priestess there too: two in one church (OR-13476).
  it('has whoever is asked along in the church, where its priest stands too, named in the answer', () => {
    const asked = Village.template.sections.filter(x => x.when === 'shrine'
      && x.lines.some(l => l.includes('_ask with ')));
    expect(asked.map(x => `${x.group} ${x.option}`)).toEqual(['thief pew', 'mage names']);
    for (const { lines } of asked) {
      expect(lines[lines.findIndex(l => l.includes('_ask with ')) + 1]).toContain(' says {{id}}.');
    }
  });
  it('has the country\'s town by road, which keeps what had made the first town full', () => {
    for (const seed of seeds) {
      const { region, s, all } = written(seed), town = Village.town(region)!;
      expect([seed, s.size, town.size]).toEqual([seed, 'hamlet', 'town']);
      const seat = region.settlements.indexOf(town);
      expect(region.atlas!.ways.some(w => w.start + w.end === seat && (w.start === 0 || w.end === 0))).toBe(true);
      const people = all(`^\\s*Person (${town.id}_\\w+) `).map(([p]) => p!);
      expect(people).toContain(`${town.id}_surveyor`);
      expect(people).toContain(`${town.id}_morwen`);
      expect(all(`^\\s*Person (${s.id}_(?:surveyor|morwen)) `)).toEqual([]);
      expect(ReferenceSettlement.encounters(region).length).toBeGreaterThan(1);
    }
  });
});
