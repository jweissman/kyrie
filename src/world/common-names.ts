import tongues, { Conceptory } from 'languages';
import data from '../../data/generation/scenes/common-names.json';
import { Draw } from './land/draw';
import { Terrain } from './land/terrain';
import type { Crossing } from './land/roads';
import type { Region } from './region-writer';

// A name in Common, and the two concepts it is made of: the land the place lies in (a glen, a brook) and what it is
// as a settlement (a watch, a stead).
export interface Common { name: string; feature: string; affix: string }
type Template = keyof typeof Conceptory.townTemplates;
interface Lexicon {
  heartland: string[]; lies: { when: string[]; weight: number; template: string }[]; ours: { names: string[] };
  country: { names: string[] };
  stands: Record<string, string>; said: Record<string, string>; land: Record<string, Record<string, string>>;
}

// The plain names the folk of the human heartland, and every folk of a world's first country, give their places: in
// the languages library's own Common, its concepts said as they are (the owner, 18 December: "for the first hex
// everything has a normal interpretable common name (the official 'loopback' or mirror-common from the `languages`
// repo)"; OR-8722). A settlement's name is drawn by the library's conceptory from its town templates, a word of the
// land it lies in and a word for a settlement (Glenwatch, Brookstead, Meadhold), with Kyrie's keyed draw for the
// library's random, keyed by the settlement's own identity so that nothing else rerolls it. Which template comes
// first is what the place lies by: a village where its road fords the river is named from the river's words, one
// under the fells from the mountain's, one by a mere from the lake's. The names come in order, the most telling
// first, for PlaceNames to take the first that no other place in the region could be taken for; what Deem drew it to
// mean, said in Common, comes last.
export class CommonNames {
  static readonly lexicon = data as Lexicon;
  // Whether a region is named in Common: the human heartland, and the first country of a world whatever its folk, for
  // the names a new life meets first are plain words (the owner, 6 December: OR-7704). Beyond it, each people's own.
  static heartland(region: Region): boolean {
    return this.lexicon.heartland.includes(region.ancestry) || this.first(region);
  }
  static human(region: Region): boolean { return this.lexicon.heartland.includes(region.ancestry); }
  static first(region: { at?: [number, number] }): boolean { return region.at?.[0] === 0 && region.at[1] === 0; }
  // How many names each of a settlement's templates is drawn for: enough that one is free of every name before it.
  static readonly drawn = 16;
  static candidates(region: Region, i: number, at: { seed: string; founding?: string }): Common[] {
    const s = region.settlements[i]!, draw = new Draw(`${at.seed}:common:${s.id}`), random = draw.next.bind(draw);
    const marks = this.marks(region, i, at.founding);
    const lies = this.lexicon.lies.filter(l => l.when.every(w => marks.has(w)));
    const all = Object.keys(Conceptory.townTemplates) as Template[];
    const first = this.ordered(lies.map(l => [l.template as Template, l.weight]), draw);
    const templates = [...new Set([...first, ...this.ordered(all.map(t => [t, 1]), draw)])];
    const named = templates.flatMap(t => Array.from({ length: this.drawn }, () =>
      Conceptory.assembleWith(random, ...Conceptory.townTemplates[t]!)).flatMap(([q, w]) => this.joined(q!, w!)));
    return [...new Map(named.map(c => [c.name, c])).values(), ...this.meant(s)];
  }
  // What Deem drew a place to mean ("cold" and "hill"), said in Common: Coldhill. Nothing, where the library's Common
  // has no concept for it.
  static meant(s: { feature?: string; affix?: string }): Common[] {
    if (!s.feature || !s.affix) { return []; }
    const [q, w] = [this.meaning(s.feature), this.meaning(s.affix)];
    return this.concept(q) && this.concept(w) ? this.joined(q, w) : [];
  }
  // A word of Deem's as the library's Common says it: the word itself where it is the library's concept, else the
  // nearest concept the library has (a weald a wood, a cave's delf a cave).
  static said(word: string): string { return this.lexicon.stands[word] ?? word; }
  // What a word means as the folk say it, where they say it by another of the library's concepts (the gloom dusk).
  private static meaning(word: string): string { return this.lexicon.said[word] ?? this.said(word); }
  // Every concept of the languages library: every word its tongues have a word for.
  static readonly concepts: Set<string> = new Set([
    ...Object.values((tongues as unknown as { languages: Record<string, { vocabulary: object }> }).languages)
      .flatMap(l => Object.keys(l.vocabulary)), ...Object.values(Conceptory.conceptKinds).flat()]);
  static concept(word: string): boolean { return this.concepts.has(word); }
  // A piece of the land named in Common, for what it is and what it is known by, its kind of land said as the folk
  // say it where the library has their word (a river a water, a forest a wood): the swans' brook is the Swansbrook,
  // the oak forest Oakwood, the snow peak Snowpeak.
  static land(feature: string, modifier: string, word: string): string[] {
    return this.joined(this.meaning(modifier), this.lexicon.land[feature]?.[word] ?? word).map(c => c.name);
  }
  // What a settlement has that a name can tell: the kind of country it is in, its lie (a river, the fells, woods), a
  // ford or a bridge where its own road crosses a river close by, a crossroads where three roads meet at it, its size,
  // and what made it (see Foundings): a settlement there for its crossing is named for the very river it crosses.
  static marks(region: Region, i: number, founding?: string): Set<string> {
    const s = region.settlements[i]!, atlas = region.atlas, seat = atlas?.seats[i];
    const marks = new Set<string>([s.size, `country:${region.terrain}`, ...seat?.lie ?? [],
      ...founding ? [founding] : []]);
    if (!atlas || !seat) { return marks; }
    const roads = atlas.ways.filter(w => w.start === i || w.end === i);
    for (const x of roads.flatMap(w => w.crossings)) {
      if (Terrain.distance(atlas.land, x.cell, seat.cell) <= 2) { marks.add(x.kind); }
    }
    const crossed = this.crossed(region, i);
    if (founding === 'crossing' && crossed) { marks.add(`crossed:${crossed.kind}`); }
    if (roads.length >= 3) { marks.add('cross'); }
    return marks;
  }
  // Where a road out of the settlement crosses a named river nearest it, within a cell or two: the crossing a
  // settlement there for its crossing is there for (as Foundings reads it).
  private static crossed(region: Region, i: number): Crossing | undefined {
    const atlas = region.atlas!, cell = atlas.seats[i]!.cell;
    return atlas.ways.filter(w => w.start === i || w.end === i).flatMap(w => w.crossings)
      .filter(x => atlas.rivers[x.river]).map(x => ({ x, d: Terrain.distance(atlas.land, x.cell, cell) }))
      .filter(c => c.d <= 2).sort((a, b) => a.d - b.d)[0]?.x;
  }
  // A list in an order drawn by weight: each the likelier to come before the rest the heavier it is.
  private static ordered<T>(entries: [T, number][], draw: Draw): T[] {
    return entries.map(([item, weight]) => ({ item, key: draw.next() ** (1 / weight) }))
      .sort((a, b) => b.key - a.key).map(x => x.item);
  }
  // Two concepts made one name the way such names are made: no word twice (Fenfen), no vowel run on from a final "e"
  // (Gladeedge), no letter doubled where the words meet (Poolland, Mossstead), none our own world has made its own
  // (Hollywood: CO-11), and none that is a word for open country (Grassland). The name is said by the languages
  // library's Common, as every tongue's names are (the owner, 31 October: OWN-51).
  static readonly tongue: Pick<ReturnType<typeof tongues.getDictionary>, 'translate'> = tongues.getDictionary('common');
  private static joined(q: string, w: string): Common[] {
    if (q.startsWith(w) || w.startsWith(q) || (q.endsWith('e') && /^[aeiou]/.test(w)) || q.at(-1) === w[0]) {
      return [];
    }
    const name = this.tongue.translate(...[q, w] as Parameters<typeof this.tongue.translate>);
    const { ours, country } = this.lexicon;
    return [...ours.names, ...country.names].includes(name) ? [] : [{ name, feature: q, affix: w }];
  }
}
