// The first hex's names, each tagged by the namer that made it and whether the languages library's Common could have
// said it (OR-8722; the owner, 18 December: "for the first hex everything has a normal interpretable common name (the
// official 'loopback' or mirror-common from the `languages` repo)"). The library's Common says a name by its concepts,
// each word as it is (its Common dictionary is the identity): a name is Common when every word of it is made of the
// library's concepts, whole (Glenwatch: glen and watch; the Deepbrook: deep and brook), a few words of grammar apart
// (the, of). Whitehythe is not: the library has no "hythe". People are not counted (their given names are names, not
// compounds of meaning); a place called by a person's name ("Levan's store") is counted by its other words.
//   bun scripts/names-census.ts [seed...]     (default s0 s4 s7)
import '../src/boot/preload';
import tongues from 'languages';
import { Conceptory } from 'languages';
import { WorldDrawings } from '../src/world/world-drawings';
import { RegionWriter } from '../src/world/region-writer';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import type { Region } from '../src/world/region-writer';

export interface Named { seed: string; namer: string; what: string; name: string; common: boolean; beyond?: boolean }

export class NamesCensus {
  static readonly seeds = ['s0', 's4', 's7'];
  // The library's concepts: every word its tongues have a word for, and every concept its conceptory draws.
  static concepts(): Set<string> {
    const manager = tongues as unknown as { languages: Record<string, { vocabulary: Record<string, string> }> };
    const words = [...Object.values(manager.languages).flatMap(l => Object.keys(l.vocabulary)),
      ...Object.values(Conceptory.conceptKinds).flat()];
    return new Set(words.map(w => w.replace(/^-|-$/g, '').toLowerCase()).filter(Boolean));
  }
  static readonly grammar = new Set(['the', 'of', 'a', 'an', 'at', 'by', 'and', 'in', 'on']);
  private static known?: Set<string>;
  // Whether the library's Common could have said a word: made whole of its concepts.
  static word(w: string, concepts = this.known ??= this.concepts()): boolean {
    const s = w.toLowerCase();
    if (!s || this.grammar.has(s)) { return true; }
    const ok: boolean[] = [true];
    for (let i = 1; i <= s.length; i++) {
      ok[i] = false;
      for (let j = 0; j < i && !ok[i]; j++) { ok[i] = !!ok[j] && concepts.has(s.slice(j, i)); }
    }
    return ok[s.length]!;
  }
  static common(name: string, skip: Set<string> = new Set()): boolean {
    return name.split(/[\s,-]+/).map(w => w.replace(/'s$|[^A-Za-zÀ-ÿĀ-ž]/g, '')).filter(w => w && !skip.has(w))
      .every(w => this.word(w));
  }
  // The names of the first country of a seed's world, as it is drawn and written.
  static async of(seed: string): Promise<Named[]> {
    const { region } = await WorldDrawings.of(seed, NodeBundleSource.shared);
    return this.region(seed, region);
  }
  static region(seed: string, region: Region): Named[] {
    const out: Named[] = [];
    const text = RegionWriter.source(region, { size: 1, contacts: [] }, {}, CanonVocabulary.context());
    // Who is a person, and who a god, is not counted: their names are names.
    const people = new Set([...text.matchAll(/^\s*Person \w+ "([^"]*)"/gm)].flatMap(m => m[1]!.split(/\s+/)));
    for (const d of [region.deity, ...text.matchAll(/(?:shrine|faith|temple|altar|chapel) of ([A-Z][\w-]*)/g)]) {
      const god = typeof d === 'string' ? d : d?.[1];
      if (god) { people.add(god); }
    }

    this.add(out, [seed, 'place-names (country)', 'region'], region.name);
    for (const s of region.settlements) {
      this.add(out, [seed, s.seat ? 'canon (city)' : s.gloss ? `place-names (${s.tongue})` : 'common-names', s.id], s.name);
    }
    for (const s of region.sites) { this.add(out, [seed, s.old ? 'old-places' : `place-names (${s.kind})`, s.id], s.name); }
    const atlas = region.atlas;
    if (atlas) {
      atlas.rivers.forEach((r, i) => this.add(out, [seed, 'land-names (river)', `river${i}`], r.naming.name));
      atlas.lakes.forEach((r, i) => this.add(out, [seed, 'land-names (lake)', `lake${i}`], r.naming.name));
      for (const z of atlas.zones) {
        this.add(out, [seed, `land-names (${z.wild})`, z.id], z.naming.name);
        this.add(out, [seed, 'land-names (peak)', `${z.id}peak`], z.peak?.naming.name);
      }
      atlas.ways.forEach(w => this.add(out, [seed, 'land-names (pass)', w.id], w.over?.name));
    } else {
      for (const l of region.land ?? []) { this.add(out, [seed, `region-land (${l.form})`, l.id], l.name); }
    }
    // An inn's sign is two words of plain English, and no name made of meaning.
    for (const s of region.settlements) { for (const w of s.inn.split(/\s+/)) { people.add(w); } }
    // And every other place the country's text names, by what its name says beyond the names above. A person called
    // for a place ("the reeve of Oakhythe") does not make the place's name a person's.
    const counted = new Set(out.map(n => n.name));
    for (const c of counted) { for (const w of c.split(/\s+/)) { people.delete(w); } }
    for (const n of out) { n.common = this.common(n.name, people); }
    for (const m of text.matchAll(/^\s*Place (\w+) "([^"]*)"/gm)) {
      const name = m[2]!;
      if (counted.has(name)) { continue; }
      // Only its proper names: a description in plain words ("the spore pit") is English, not a name.
      const rest = [...counted].reduce((n, c) => n.split(c).join(' '), name).split(/\s+/)
        .filter(w => /^[A-ZÀ-ÞĀ-Ž]/.test(w)).join(' ');
      if (!this.common(rest, people)) {
        const namer = this.written(m[1]!);
        out.push({ seed, namer, what: m[1]!, name, common: this.plain.has(rest),
          ...namer.startsWith('beyond') ? { beyond: true } : {} });
      }
    }
    return out;
  }
  private static add(out: Named[], [seed, namer, what]: [string, string, string], name: string | undefined): void {
    if (name) { out.push({ seed, namer, what, name, common: false }); }
  }
  // Who wrote a place's name: a gate to a province (an authored country beyond, reached from the first) or its way in
  // within the first town's hex (OR-8125), both named by the province, the edge of
  // the country (its neighbours' names), or the kits and templates written into it.
  private static written(id: string): string {
    return /^(gate|way)_/.test(id) ? 'beyond (a province)' : id.startsWith('edge_') ? 'beyond (a neighbour)'
      : 'written';
  }
  // What the country's templates write in plain English words, not a name made of meaning: an inn's sign, the
  // ocean, the delvers who worked a mine; and a house by the name of the family that had it, which is a person's and no
  // place's (Harry Undley's mother built hers: data/situations/stately-home).
  static readonly plain = new Set(['Lucky Dragon', 'Eastern Ocean', "Delvers'", 'Undley House']);
  static async run(seeds = this.seeds): Promise<Named[]> {
    return (await Promise.all(seeds.map(s => this.of(s)))).flat();
  }
}

if (import.meta.main) {
  const seeds = process.argv.slice(2);
  const all = await NamesCensus.run(seeds.length ? seeds : NamesCensus.seeds);
  const by = new Map<string, { all: number; not: number }>();
  for (const n of all) {
    const c = by.get(n.namer) ?? { all: 0, not: 0 };
    c.all++; c.not += n.common ? 0 : 1; by.set(n.namer, c);
  }
  for (const [namer, c] of [...by].sort()) { console.log(`${namer.padEnd(28)} ${c.all} names, ${c.not} not Common`); }
  const own = all.filter(x => !x.beyond), not = own.filter(x => !x.common);
  for (const n of not) { console.log(`  ${n.seed} ${n.namer} ${n.what}: ${n.name}`); }
  for (const seed of new Set(own.map(n => n.seed))) {
    const of = own.filter(n => n.seed === seed);
    console.log(`${seed}: ${of.filter(n => !n.common).length} of ${of.length} not Common`);
  }
  console.log(`not Common in the first country: ${not.length} of ${own.length}`
    + ` (beyond it, its provinces' and neighbours' names: ${all.length - own.length})`);
}
