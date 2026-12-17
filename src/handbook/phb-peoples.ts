import tongues from 'languages';
import peoples from '../../data/generation/tables/peoples.json';
import folk from '../../data/generation/scenes/folk.json';
import atlas from '../../data/imbar/atlas.json';
import { Canon } from '../canon/canon';
import { CharacterFacts } from '../rules/character-facts';
import { HandbookText } from './text';
import { CommonNames } from '../world/common-names';
import { PlaceNames } from '../world/place-names';

interface Settled { majority: string; others: string[] }
// What the encyclopedia tells of a people beside its qualities, as a stat block (the owner, 18 November, OR-83: "the
// encyclopedia entries we show for ancestries and classes should be a bit deeper ... Ancestries especially seem like
// they need a SRD style stat block"): its build and ages as written, and what the world is drawn from: the country
// it is the folk of and the country it lives among others in (the region tables), the tongue its places are named in
// (see PlaceNames), and names its children are given.
export class PeopleFacts {
  static of(id: string): [string, string][] {
    const a = Canon.ancestries[id]!, lives = this.lives(id), tongue = this.tongue(id), names = this.names(id);
    const weapons = Object.entries(a.natural ?? {}).map(([name, damage]) =>
      `${HandbookText.capital(name.replaceAll('_', ' '))} (${damage})`);
    const languages = (a.tongues?.length ? a.tongues : ['common'])
      .map(name => HandbookText.capital(name.replaceAll('_', ' '))).join(', ');
    return [['Size', HandbookText.capital(a.size ?? 'medium')],
      ['Natural armour', a.hide ? `${a.hide > 0 ? '+' : ''}${a.hide}` : 'None'],
      ...weapons.length ? [['Natural weapons', weapons.join('; ')] as [string, string]] : [],
      ['Languages', languages], ...a.build ? [['Build', a.build] as [string, string]] : [],
      ...a.ages ? [['Ages', a.ages] as [string, string]] : [],
      ...lives, ...tongue ? [['Tongue', tongue] as [string, string]] : [], ...names ? [['Names', names] as [string, string]] : []];
  }
  // The country it is the folk of, and where it lives among another folk, by terrain.
  private static lives(id: string): [string, string][] {
    const groups = Object.entries(peoples.regionPeoples.groups as Record<string, Settled[]>);
    const own = groups.filter(([, g]) => g.some(x => x.majority === id)).map(([t]) => t);
    const among = groups.filter(([t, g]) => !own.includes(t) && g.some(x => x.others.includes(id))).map(([t]) => t);
    return [...own.length ? [['Folk of', this.listed(own)] as [string, string]] : [],
      ...among.length ? [['Lives among others in', this.listed(among)] as [string, string]] : []];
  }
  private static tongue(id: string): string | undefined {
    const own = PlaceNames.tongues[id];
    if (!own) { return undefined; }
    const name = tongues.getDictionary(own).name;
    return CommonNames.lexicon.heartland.includes(id) ? `Common; ${name} in what the old kingdom named` : name;
  }
  private static names(id: string): string | undefined {
    const given = (folk.given as Record<string, Record<string, string[]>>)[id];
    return given ? ['she', 'he', 'they'].flatMap(k => (given[k] ?? []).slice(0, 3)).join(', ') : undefined;
  }
  // What more its page tells (the owner, 24 December: "Ancestries need more information. Maybe we should add a few
  // more sections to each one"; OR-9721), each read from a record the world is made from, after its one account and
  // never splitting it (OR-8552): the countries of Imbar it is the folk of (the strategic atlas), the peoples it lives
  // beside, country by country (the region tables), and how the towns say it came (the tables a town is told from),
  // framed as told. A people no record speaks of has none of them: what is missing is the data's, never filled here.
  static readonly heads = ['Their country', 'Neighbours', 'As the towns tell it'] as const;
  static parts(id: string): [string, string][] {
    const countries = atlas.countries.filter(c => c.ancestry === id)
      .map(c => `${c.name}: ${c.facts.polity}${c.facts.people ? `; ${c.facts.people}` : ''}.`);
    const beside = this.beside(id), came = (peoples.peopleCame.groups as Record<string, string[]>)[id] ?? [];
    const told = came.map(x => x.replaceAll('{trade}', 'work').replaceAll('{majority}', 'folk they live among'));
    const [country, neighbours, towns] = this.heads;
    return [...countries.length ? [[country, countries.join(' ')] as [string, string]] : [],
      ...beside.length ? [[neighbours, `${beside.join('; ')}.`] as [string, string]] : [],
      ...told.length ? [[towns, `${told.length > 1 ? `In one town they ${told[0]}; in another, they ${
        told[1]}` : `They ${told[0]}`}.`] as [string, string]] : []];
  }
  // The peoples it shares a country with, by terrain: "In mountain country, human folk, gnomes and birdfolk".
  private static beside(id: string): string[] {
    const groups = Object.entries(peoples.regionPeoples.groups as Record<string, Settled[]>);
    return groups.flatMap(([terrain, g]) => {
      const with_ = [...new Set(g.filter(x => x.majority === id || x.others.includes(id))
        .flatMap(x => [x.majority, ...x.others]))].filter(x => x !== id).map(x => this.folk(x));
      return with_.length ? [`in ${terrain} country, ${this.and(with_)}`] : [];
    }).map((x, i) => i ? x : x.charAt(0).toUpperCase() + x.slice(1));
  }
  // A people said as many: the region tables' word for its folk, else its name.
  private static folk(id: string): string {
    return (peoples.folkWord.groups as Record<string, string[]>)[id]?.[0]
      ?? `${(CharacterFacts.given.ancestries()[id]?.name ?? id).toLowerCase()} folk`;
  }
  private static and(xs: string[]): string {
    return xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0]!;
  }
  private static listed(terrains: string[]): string {
    const words = terrains.map(t => `${t} country`);
    return words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0]!;
  }
}
