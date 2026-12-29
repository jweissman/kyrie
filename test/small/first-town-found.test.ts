import { describe, expect, it } from 'bun:test';
import { ModuleSource } from 'kyr-lang';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { AdventureHearsay } from '../../src/world/adventure-hearsay';
import { CountryPlaces } from '../../src/world/country-places';
import { CountryWritten } from '../../src/world/country-written';
import { Origins } from '../../src/world/origins';
import { QuarterImports } from '../../src/world/quarter-imports';
import { RegionWriter } from '../../src/world/region-writer';
import { ScenarioWord } from '../../src/world/scenario-word';
import { Village } from '../../src/world/village';
import { WorldAssembler } from '../../src/world/world-assembler';
import { WorldDrawings } from '../../src/world/world-drawings';

// What the reasons for coming and the installed stories led to in the first town is found in the village or in the
// town (DR-510, OR-13295): whoever they send a company to is somebody who stands somewhere, wherever they send it is
// a place that a company can walk to from the village's green, and the ways told there join. Read of the country as
// written, whatever is hidden there yet and whatever door is shut: a lead nobody could ever follow is what fails here.
const seeds = ['s0', 'talirawe', 'pufopude', 'fowigono', 'nuvabefu'];
const base = NodeBundleSource.shared, solo = { size: 1, contacts: [] };
const asText = <T>(run: () => T): T => {
  const was = ModuleSource.asText;
  ModuleSource.asText = true;
  try { return run(); } finally { ModuleSource.asText = was; }
};
const unquoted = (kyr: string) => kyr.replace(/"(?:[^"\\]|\\.)*"/g, '""');

// A country as Kyr: who stands where, which way joins what, and all that can be walked to from the village's green.
class Written {
  readonly at = new Map<string, string>();
  readonly ways = new Map<string, [string, string]>();
  readonly reached: Set<string>;
  readonly named: Set<string>;
  readonly places: Set<string>;
  constructor(readonly kyr: string, green: string) {
    const bare = unquoted(kyr);
    for (const [, id, place] of bare.matchAll(/^ *(?:Person|Item|Thing|Hazard) (\w+) .*? at (\w+)/gm)) {
      this.at.set(id!, place!);
    }
    for (const [, id, a, b] of bare.matchAll(/^ *Passage (\w+) "" is \w+ between (\w+) and (\w+)/gm)) {
      this.ways.set(id!, [a!, b!]);
    }
    this.named = new Set([...bare.matchAll(/^ *(?:Place|Person|Passage|Entity|Discovery|Item|Thing|Hazard) (\w+)/gm)]
      .map(m => m[1]!));
    this.places = new Set([...bare.matchAll(/^ *Place (\w+)/gm)].map(m => m[1]!));
    this.reached = new Set([green]);
    for (let more = true; more;) {
      more = false;
      for (const [a, b] of this.ways.values()) {
        if (this.reached.has(a) !== this.reached.has(b)) { this.reached.add(a).add(b); more = true; }
      }
    }
    const within = new Map([...bare.matchAll(/^ *Place (\w+) "" is \w+ within (\w+)/gm)]
      .map(m => [m[1]!, m[2]!]));
    for (const p of [...this.reached]) {
      for (let whole = within.get(p); whole; whole = within.get(whole)) { this.reached.add(whole); }
    }
  }
  // Whether somebody or somewhere is there to be gone to.
  found(id: string): boolean { return this.reached.has(this.at.get(id) ?? id); }
  // Of the ways told, one by one, those that join neither to the one before nor (the first) to where it is told.
  apart(from: string, told: string[]): string[] {
    let here = new Set([from]);
    return told.filter(w => {
      const ends = this.ways.get(w), on = !!ends?.some(p => here.has(p));
      here = new Set([...ends ?? [], ...here]);
      return !on;
    });
  }
}
const kept = new Map<string, ReturnType<typeof write>>();
const written = (seed: string) => kept.get(seed) ?? kept.set(seed, write(seed)).get(seed)!;
const write = async (seed: string) => {
  const drawing = await WorldDrawings.of(seed, base), { region } = drawing, village = region.settlements[0]!;
  const kyr = RegionWriter.source(region, solo, CountryWritten.taken(drawing.placements), CanonVocabulary.context());
  const country = new Written(kyr, `${village.id}_green`);
  return { ...drawing, village, town: Village.town(region)!, country };
};
describe('what led to the first town', () => {
  it('is found by every reason for coming: whoever and wherever its aims send a company', async () => {
    const reasons = await Origins.load(base);
    for (const seed of seeds) {
      const { region, placements, country, village } = await written(seed);
      const held = reasons.filter(o => Origins.offered([o], region, placements).length);
      expect([seed, held.map(o => o.manifest.id).sort()])
        .toEqual([seed, ['debt', 'lost', 'map', 'order', 'wager', 'wanderer']]);
      for (const o of held) {
        const files: Record<string, string> = {}, id = o.manifest.id;
        const { request, start } = asText(() => Origins.write(o, { region, placements, protagonist: 'Wenna', root: 'w',
          files }))!;
        const kyr = unquoted(files['w/origin/origin.kyr']!), local = (x: string) => request.imports![x]?.replace('region.', '') ?? x;
        const aims = [...kyr.matchAll(/^ *Objective \w+ .* toward (\w+)(?: by (\w+))? ""/gm)]
          .flatMap(m => [m[1]!, m[2]].filter(x => !!x)).map(x => local(x!));
        const own = new Map([...kyr.matchAll(/^ *Item (\w+) .*? at (\w+)/gm)].map(m => [m[1]!, local(m[2]!)]));
        expect([seed, id, aims.length > 0, country.found(start.approach ? `${village.id}_green` : start.place)])
          .toEqual([seed, id, true, true]);
        expect([seed, id, aims.filter(x => !country.found(own.get(x) ?? x))]).toEqual([seed, id, []]);
        for (const [, fact, way] of kyr.matchAll(/leadsVia\((\w+), (\w+)\)/g)) {
          expect([seed, id, fact, country.apart(`${village.id}_green`, [local(way!)])]).toEqual([seed, id, fact, []]);
        }
      }
    }
  });
  it('is told of in the village by somebody who is there, and gone to by ways that join', async () => {
    for (const seed of seeds) {
      const { region, country, village } = await written(seed);
      const kyr = unquoted(AdventureHearsay.source(region, village));
      const stories = [...kyr.matchAll(/leadsTo\((\w+)_told, (\w+)\)/g)];
      expect(stories.length).toBeGreaterThan(50);
      for (const [, id, to] of stories) {
        const who = new RegExp(`testimony\\((\\w+), ${id}_word\\)`).exec(kyr)![1]!;
        const ways = [...kyr.matchAll(new RegExp(`leadsVia\\(${id}_told, (\\w+)\\)`, 'g'))].map(m => m[1]!);
        expect([seed, id, country.at.get(who)?.startsWith(`${village.id}_`), country.reached.has(to!),
          country.reached.has(to!.replace(/^way_/, 'gate_')), country.apart(`${village.id}_green`, [...ways, `${to}_track`])])
          .toEqual([seed, id, true, true, true, []]);
      }
    }
  });
  it('is found by every story drawn in the country: whoever tells of it, and all of the country that it is about', async () => {
    for (const seed of seeds) {
      const { region, country, placements, library, standing, heralds, context } = await written(seed);
      const hearts = CountryPlaces.hearts(country.kyr.split('\n'));
      const { exports } = RegionWriter.manifests(region, { company: solo, taken: CountryWritten.taken(placements) })
        .country;
      for (const p of placements) {
        const entry = [...library, ...standing, ...heralds].find(e => e.manifest.id === p.scenario)!;
        const word = ScenarioWord.of(entry.manifest, p, { region, contacts: [] });
        const requests = WorldAssembler.requests(entry, p, base, { context, region });
        QuarterImports.bind(requests, hearts);
        const asked = [...requests, word].flatMap(r => Object.values(r?.imports ?? {}))
          .filter(i => i.startsWith('region.') && i !== 'region.party').map(i => i.replace('region.', ''))
          .map(id => exports?.[id] ?? id);
        const missing = [...new Set(asked)].filter(id => !country.named.has(id) && id !== 'region');
        expect([seed, p.scenario, missing]).toEqual([seed, p.scenario, []]);
        const gone = asked.filter(id => country.at.has(id) || country.places.has(id));
        expect([seed, p.scenario, gone.filter(id => !country.found(id))]).toEqual([seed, p.scenario, []]);
      }
    }
  });
  // The village keeps no inn, as the first page says: its healer had promised to tell a tale "in the taproom for a
  // year", and the trader at the gate had a glass case by the door.
  it('is spoken of in the village as the village is, by its people and by whoever comes there', async () => {
    const without = /\b(taproom|tavern|alehouse|innkeeper|the inn|glass case)\b/i, reasons = await Origins.load(base);
    for (const seed of seeds) {
      const { region, placements, country, village } = await written(seed), said: string[] = [];
      let its = false;
      for (const line of country.kyr.split('\n')) {
        if (/^ {2}\w/.test(line)) { its = new RegExp(`\\b${village.id}_`).test(unquoted(line)); }
        if (its) { said.push(...line.match(/"(?:[^"\\]|\\.)*"/g) ?? []); }
      }
      expect(said.length).toBeGreaterThan(500);
      const told = Origins.choices(reasons, region, placements, CanonVocabulary.context());
      said.push(...told.map(c => c.choice), ...told.flatMap(c => c.opening?.beats.map(b => JSON.stringify(b)) ?? []));
      expect([seed, said.filter(s => without.test(s.replace(/\{\w+\}/g, '')))]).toEqual([seed, []]);
    }
  });
});
