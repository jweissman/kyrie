import tongues from 'languages';
import { Expressions } from '../rules/expressions';
import { GenerationSetting } from '../canon/generation-setting';
import { RegionLand, type Landmark } from './region-land';
import { CommonNames } from './common-names';
import { TongueNames } from './tongue-names';
import { Names } from '../ports/names';
import { OldPlaces } from './old-places';
import { Foundings } from './founding';
import { WorldShape } from './world-shape';
import type { Naming } from './land/land-names';
import type { Region, Settlement, Site } from './region-writer';

interface Named { name: string; feature?: string; affix?: string; gloss?: string; tongue?: string }
// What a name must stand apart from: the names already given in the region, and the meanings already said by places of
// its kind; and where another can be drawn from.
interface Distinction {
  taken: string[]; parts: Set<string>; rng: Expressions; features: string[]; affixes: string[];
  english: (f: string, a: string) => string; kind?: string; prefix?: string;
}
interface Tables {
  placeFeature: { groups: Record<string, string[]> }; placeAffix: { groups: Record<string, string[]> };
  siteNoun: { groups: Record<string, string[]> };
}
// Generated places named in the tongue of the folk who live there. Deem chooses what a name means (a feature and an
// affix from the region's tables: "cold" and "hill"); the region's language says it ("Chealdholm", in Westron), and
// the place keeps the meaning so a description can tell it. A name whose parts the language lacks stays as Deem said.
// No two places in a region are named so alike that a traveller could take one for the other: a settlement whose name
// would echo one already given takes the next of its terrain's features and affixes that does not. The region's land
// (its river, lake, peak, pass and wood) is named the same way. Ruins, barrows and towers were there before the folk,
// and are named in Aenean, the old tongue. The settlements of the human heartland are named in plain Common, for what
// they lie by (see CommonNames), and need no meaning told.
export class PlaceNames {
  // The tongue each people names its places in: and the peoples of a tongue of their own (TongueNames: the lizardfolk
  // and the kobolds in Vyrmál, the elder wyrm-speech, as the SRD has them speak Draconic).
  static readonly tongues: Record<string, string> = { human: 'westron', elf: 'quenya', dwarf: 'khuzdul',
    ...TongueNames.peoples };
  // The tongue a region and its land are named in: plain Common in the human heartland, else its folk's.
  static landTongue(region: Region): string {
    return CommonNames.heartland(region) ? 'common' : this.tongues[region.ancestry] ?? 'westron';
  }
  // The starting country's sites, its old places called first by their Common meaning (see OldPlaces).
  static called(region: Region): Site[] { return OldPlaces.called(region); }
  // What was built before the folk came (a ruin, a barrow, a tower) keeps its name in the old tongue.
  static readonly old = ['ruin', 'barrow', 'tower'];
  static render(region: Region, seed = region.name): Region {
    const tongue = this.tongues[region.ancestry] ?? 'westron', rng = new Expressions(`${seed}:names`);
    const tables = GenerationSetting.tables as unknown as Tables;
    const features = tables.placeFeature.groups[region.terrain] ?? [];
    const affixes = tables.placeAffix.groups[region.terrain] ?? [];
    const named = { ...region, ...this.named(this.calling(region), this.landTongue(region)) };
    const parts = new Set<string>();
    // A country of a great region is called its own name of it (see WorldShape). A heartland country called in
    // Common keeps the Westron name it was drawn under as the key its draws are seeded by (see RegionKey).
    named.name = WorldShape.named(region.great, named.name);
    const drawn = WorldShape.named(region.great, this.named(region, tongue).name ?? region.name);
    if (drawn !== named.name) { named.key = drawn; }
    const taken = [named.name, ...this.landmarks(region).map(l => l.name)];
    const at = { taken, parts, rng, features, affixes, english: this.joined };
    // What made each settlement (see Foundings) is read first in the heartland, where it can be what a name tells.
    const kinds = CommonNames.heartland(region) && region.atlas ? Foundings.kinds(named) : undefined;
    const said = this.settled(named, tongue, kinds);
    const settlements = region.settlements.map((s, i) => ({ ...s, ...said[i] === 'common'
      ? this.common(named, i, { ...at, seed, founding: kinds?.[i] }) : this.chained(s, said[i]!, { ...at, seed })
        ?? this.distinct(s, said[i]!, at) }))
      .map((s, i) => i === 0 && region.seat ? this.city(s, region.seat, taken) : s);
    // A work keeps the name the folk wore it down to (see Histories); any other site is named here.
    taken.push(...region.sites.filter(s => s.work).map(s => s.name));
    const own = this.landTongue(region);
    const sites = region.sites.map(s => s.work ? s : this.site(s, { region: named, tongue: own, taken, parts, rng }));
    return { ...named, settlements, sites, land: region.atlas ? this.landmarks(region)
      : RegionLand.shape(region.terrain, tongue, `${seed}:land`, taken) };
  }
  // The chief town of a country a city of the canon is built in is the city, called what the canon calls it (Dun
  // Rìerdan), with no meaning of a drawn name told. Its drawn name is given first and kept from the rest as before, so
  // the country's other places are named as they were.
  private static city(s: Settlement, seat: NonNullable<Region['seat']>, taken: string[]): Settlement {
    const city: Settlement = { ...s, name: seat.name, seat: seat.identity };
    delete city.gloss; delete city.tongue; delete city.feature; delete city.affix;
    taken.push(seat.name);
    return city;
  }
  // The land a region is known by, from its atlas: its great river and lake, its largest wood, the pass its roads
  // climb, its highest peak.
  static landmarks(region: Region): Landmark[] {
    const atlas = region.atlas;
    if (!atlas) { return []; }
    const wood = atlas.zones.find(z => z.wild === 'wood'), pass = atlas.ways.find(w => w.over)?.over;
    const peak = atlas.zones.find(z => z.peak)?.peak?.naming;
    const found: [Landmark['form'], Naming | undefined][] = [['river', atlas.rivers[0]?.naming],
      ['lake', atlas.lakes[0]?.naming], ['wood', wood?.naming], ['pass', pass], ['peak', peak]];
    return found.filter((f): f is [Landmark['form'], Naming] => !!f[1])
      .map(([form, n]) => ({ id: form, form, name: n.name, gloss: n.gloss, tongue: n.tongue, modifier: n.modifier }));
  }
  // A site named after the region was: one a scenario asked for, kept as distinct as the rest.
  static another(region: Region, site: Site, seed: string): Site {
    const taken = [region.name, ...region.settlements.map(s => s.name), ...region.sites.map(s => s.name),
      ...(region.land ?? []).map(l => l.name)];
    const parts = new Set(region.sites.flatMap(s => [`site:${s.affix}`, `site:of:${s.feature}`]));
    return this.site(site, { region, tongue: this.landTongue(region), taken, parts,
      rng: new Expressions(`${seed}:names`) });
  }
  private static site(s: Site, at: { region: Region; tongue: string; taken: string[]; parts: Set<string>;
    rng: Expressions }): Site {
    const tables = GenerationSetting.tables as unknown as Tables;
    return { ...s, ...this.distinct(s, this.old.includes(s.kind) ? 'aenean' : at.tongue, { ...at,
      features: tables.placeFeature.groups[at.region.terrain] ?? [], affixes: tables.siteNoun.groups[s.kind] ?? [],
      english: this.spaced, kind: s.kind }) };
  }
  // The tongue each settlement is named in: its own folk's, so that a dwarf hold in human country has a Khuzdul name.
  // In the human heartland the rest are named in plain Common, but for one built round the makers' work (see
  // Foundings), which keeps the name it had in the old kingdom's day, in Westron. In the first country, all in Common.
  private static settled(region: Region, tongue: string, kinds?: string[]): string[] {
    const heartland = CommonNames.human(region);
    return region.settlements.map((s, i) => {
      // In the heartland a people of a tongue of its own (TongueNames: the lizardfolk) is named in Common like its
      // neighbours, as the half-orcs are: only the old kingdoms' peoples, the elves and the dwarves, keep their own.
      const own = heartland && TongueNames.of(s.folk ?? '') ? undefined : this.tongues[s.folk ?? ''];
      // The first country is the first a life meets, and every place in it is named in Common whoever built it (the
      // owner, 18 December: "for the first hex everything has a normal interpretable common name"; OR-8722).
      if (CommonNames.first(region)) { return 'common'; }
      if (!heartland || (own && own !== tongue)) { return own ?? tongue; }
      return kinds?.[i] === 'ancient' ? tongue : 'common';
    });
  }
  // A settlement's Common name: the first of those its lie gives (see CommonNames) that nothing named before it could
  // be taken for, and that says nothing another Common name already says (no two fords); else what Deem drew it to
  // mean.
  private static common(region: Region, i: number, at: Distinction & { seed: string; founding?: string }):
    Partial<Named> {
    const s = region.settlements[i]!, own = CommonNames.meant(s)[0] ?? { name: s.name };
    const common = { ...at, prefix: 'common:' }, candidates = CommonNames.candidates(region, i, at);
    return this.take(candidates.find(c => this.free(c, common)) ?? own, common);
  }
  // How Deem says a name the folk's tongue cannot: "Coldhill" for a settlement, "Cold Barrow" for a site.
  private static joined(f: string, a: string): string { return `${f[0]!.toUpperCase()}${f.slice(1)}${a}`; }
  private static spaced(f: string, a: string): string {
    return `${f[0]!.toUpperCase()}${f.slice(1)} ${a[0]!.toUpperCase()}${a.slice(1)}`;
  }
  // A place's own name if nothing named before it could be taken for it and it says nothing another settlement (or
  // site) already says: no two "dales", no two "Wet" anythings. Else the first of its terrain's other features and
  // affixes that does neither, in the folk's tongue when it has the words and as Deem would say it when not.
  private static distinct<T extends Named>(place: T, tongue: string, at: Distinction): Partial<Named> {
    const own = { ...place, ...this.named(place, tongue, !!at.kind) };
    if (this.free(own, at)) { return this.take(own, at); }
    const others = RegionLand.order(at.features, at.rng)
      .flatMap(f => RegionLand.order(at.affixes, at.rng).map(a => ({ feature: f, affix: a })))
      .map(c => ({ ...c, name: at.english(c.feature, c.affix), ...this.named(c, tongue, !!at.kind) }));
    // Where every other says something already said (a second cave in Common, its words all said as "cave"), its own
    // is kept unless a place is already called so; then the first that no place is called (suvivuza's two Iron Caves:
    // OR-9583).
    return this.take(others.find(c => this.free(c, at))
      ?? (this.unnamed(own, at) ? own : others.find(c => this.unnamed(c, at))) ?? own, at);
  }
  // Whether no place is yet called by a name.
  private static unnamed(c: Partial<Named>, at: Distinction): boolean {
    return !!c.name && !at.taken.some(t => t.toLowerCase() === c.name!.toLowerCase());
  }
  // A settlement of a tongue whose place names are chained (TongueNames.placed: Vyrmál's, one in three) may take a
  // name in the manner of the tongue's place names, drawn by the chain that learnt them, apart from every name given
  // in the country: new, and no compound of what it means. Drawn on a stream of the settlement's own, so that a
  // country with none of the tongue's is named as ever.
  private static chained(s: Settlement, tongue: string, at: Distinction & { seed: string }):
    Partial<Named> | undefined {
    const once = TongueNames.placed(tongue), rng = new Expressions(`${at.seed}:${s.id}:chained`);
    if (!once || rng.number(`1d${once}`) !== 1) { return undefined; }
    const drawn = TongueNames.places(tongue).draw(12, { random: Names.seeded(`${at.seed}:${s.id}:chain`),
      excluded: new Set(at.taken.map(t => t.toLowerCase())), words: TongueNames.english() });
    const free = drawn.filter(n => at.taken.every(t => !RegionLand.confusable(n, t)));
    if (!free.length) { return undefined; }
    const name = free[rng.number(`1d${free.length}`) - 1]!;
    at.taken.push(name);
    return { name, tongue: tongues.getDictionary(tongue).name };
  }
  // The name chosen, taken: no later place may be named like it or say what it says.
  private static take(chosen: Partial<Named>, at: Distinction): Partial<Named> {
    const prefix = this.prefix(at);
    at.taken.push(chosen.name!);
    at.parts.add(`${prefix}${chosen.affix}`).add(`${prefix}of:${chosen.feature}`);
    const { name, feature, affix, gloss, tongue: said } = chosen;
    return { name, feature, affix, ...gloss ? { gloss, tongue: said } : {} };
  }
  private static free(c: Partial<Named>, at: Distinction): boolean {
    const prefix = this.prefix(at);
    return !!c.name && at.taken.every(t => !RegionLand.confusable(c.name!, t))
      && !at.parts.has(`${prefix}${c.affix}`) && !at.parts.has(`${prefix}of:${c.feature}`);
  }
  // Sites' meanings are kept apart from settlements', and Common names' from the rest.
  private static prefix(at: Distinction): string { return at.prefix ?? (at.kind ? 'site:' : ''); }
  // What a drawn region will be called, in its own folk's tongue (for the folk of the region next to it).
  static regionName(region: Region): string {
    return WorldShape.named(region.great, this.named(this.calling(region), this.landTongue(region)).name
      ?? region.name);
  }
  // What a region is called by: what it was drawn as, or what it is called apart by (see calledApart).
  private static calling(region: Region): Region { return region.called ? { ...region, ...region.called } : region; }
  // A region called apart from names near it (WorldGrid.drawn, OR-9583): the first of its terrain's features and
  // affixes, in an order of its own, that makes a name none of them is; its draws are seeded as before (RegionKey).
  static calledApart(region: Region, near: readonly string[], seed: string): Region {
    const tables = GenerationSetting.tables as unknown as Tables, rng = new Expressions(seed);
    const features = RegionLand.order(tables.placeFeature.groups[region.terrain] ?? [], rng);
    const affixes = RegionLand.order(tables.placeAffix.groups[region.terrain] ?? [], rng);
    for (const feature of features) {
      for (const affix of affixes) {
        const called = { ...region, called: { feature, affix } };
        if (!near.includes(this.regionName(called))) { return called; }
      }
    }
    return region;
  }
  // A place's name in Common, its words apart, from what it means (the Cold Barrow): the starting country's first
  // name for an old place (see OldPlaces).
  static inCommon(place: { feature?: string; affix?: string }): string | undefined {
    return this.named(place, 'common', true).name;
  }
  // In Common a site's words stand apart (the Cold Barrow), and the name needs no meaning told.
  private static named(place: { feature?: string; affix?: string }, tongue: string, apart = false): Partial<Named> {
    // A part drawn twice ("fen" and "fen") is said once.
    const parts = [...new Set([place.feature, place.affix])];
    if (parts.some(p => !p)) { return {}; }
    const dictionary = tongues.getDictionary(tongue);
    if (tongue === 'common') {
      // Said by the library's own concepts: a word of Deem's it lacks by the nearest it has (CommonNames.said).
      const said = [...new Set(parts.map(p => CommonNames.said(p!)))];
      const name = apart ? said.map(p => this.say(dictionary, [p])).join(' ') : this.say(dictionary, said);
      return { name, feature: said[0], affix: said.at(-1) };
    }
    try {
      return { name: this.say(dictionary, parts.map(p => TongueNames.word(tongue, p!))),
        gloss: parts.join(' '), tongue: dictionary.name, feature: parts[0], affix: parts.at(-1) };
    } catch { return {}; }
  }
  private static say(dictionary: ReturnType<typeof tongues.getDictionary>, parts: string[]): string {
    return dictionary.translate(...parts as Parameters<typeof dictionary.translate>).trim();
  }
}
