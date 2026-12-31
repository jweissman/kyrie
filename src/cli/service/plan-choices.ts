import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { NodeBundleSource } from '../../campaign/node-bundle-source';
import ancestries from '../../../data/catalog/ancestries.json';
import religion from '../../../data/catalog/religion.json';
import shape from '../../../data/imbar/shape.json';
import { Creation } from '../../../web/engine/creation';
import { CountryDesigns, type CountryDesign } from '../../world/country-design';
import { FirstTurns } from '../../world/first-turns';
import { StockOpenings } from '../../world/stock-openings';
import { PlanMatch, type Held } from './plan-match';

export interface Adventure {
  id: string; title: string; story: string; about: string[]; wants?: Record<string, string[]>;
}
// Where an adventure stands in a country: each of its places by what the country calls it.
type Named = ReadonlyMap<string, string>;
export interface Refused { asked: string; why: string; nearest?: string }
interface Scenario { id: string; name: string; context?: Record<string, string[]>; hooks?: { topic?: string }[];
  places: Record<string, { settlement?: string }>; modules: { bundle: string }[] }

// Everything a narrator may ask of a country, a life and an opening before play, gathered (OR-14001): what the
// world's own tables can draw, and for what they cannot, the nearest they can.
export class PlanChoices {
  // Words a narrator is likely to use, and the land they mean.
  private static readonly lands: Record<string, string> = { marsh: 'swamp fen bog wetland delta reeds salt river lake',
    mountain: 'hill highland peak crag fell mine moor alps stone', forest: 'wood woodland jungle wild green grove',
    frost: 'snow ice tundra winter north arctic glacier cold' };
  private static known?: Scenario[];
  private static scenarios(): Scenario[] {
    return this.known ??= ['library', 'standing'].flatMap(index => this.read<{ scenarios: string[] }>(`scenarios/${index}.json`)
      .scenarios.map(file => this.read<Scenario>(`scenarios/${file}`)));
  }
  static adventures(at?: (id: string) => Named | undefined): Adventure[] {
    return this.scenarios().flatMap(s => {
      const named = at?.(s.id);
      if (at && !named) { return []; }
      const about = (s.hooks ?? []).flatMap(h => h.topic ? [h.topic.replaceAll(/\{(\w+)\}/g, (_, id: string) =>
        named?.get(id) ?? (s.places[id]?.settlement ? 'a town' : 'a wild place'))] : []);
      return [{ id: s.id, title: s.name, story: this.story(s), about, ...s.context ? { wants: s.context } : {} }];
    });
  }
  private static story(s: Scenario): string {
    const told = s.modules.map(({ bundle }) => this.described(join(bundle.replace(/^(\.\.\/)+/, ''), '..')));
    return told.reduce((a, b) => b.length > a.length ? b : a, '');
  }
  // What a module says it is about, in its author's own words: the fullest there is among its files, whoever and
  // wherever is named in it called by the name it is written by.
  private static described(directory: string): string {
    const dir = join(NodeBundleSource.root, 'data', directory);
    const told = readdirSync(dir).filter(f => /\.(kyr|kyrt|scene)$/.test(f)).flatMap(f =>
      [...readFileSync(join(dir, f), 'utf8').matchAll(/^ {2}Description "([^"]+)"|^description: (.+)$/gm)]
        .map(m => (m[1] ?? m[2])!));
    return told.reduce((a, b) => b.length > a.length ? b : a, '').replaceAll('{town}', 'the town')
      .replace(/\{([a-z])(\w*)\}/g, (_, first: string, rest: string) => (first.toUpperCase() + rest).replaceAll('_', ' '));
  }
  static openings(): { id: string; title: string; about: string }[] {
    return StockOpenings.named.filter(id => id !== StockOpenings.none).map(id => ({ id, about: this.described(`openings/${id}`),
      title: this.read<{ title: string }>(`openings/${id}/opening.json`).title }));
  }
  static all() {
    const { standings = [], callings, backgrounds, ancestries: peoples } = Creation.catalog();
    return { country: { ...CountryDesigns.choices(), adventures: this.adventures() }, openings: this.openings(),
      turns: FirstTurns.all(),
      life: { ancestry: this.ids(peoples), calling: this.ids(callings), standing: this.ids(standings),
        background: this.ids(backgrounds) } };
  }
  private static ids(of: readonly { id: string }[]): string[] { return of.map(x => x.id); }
  static held(): Held[] {
    return [...this.adventures().map(a => ({ kind: 'adventure', id: a.id, name: a.title, said: `${a.story} ${a.about.join('; ')}` })),
      ...this.openings().map(o => ({ kind: 'opening', id: o.id, name: o.title, said: o.about })),
      ...FirstTurns.all().map(t => ({ kind: 'first turn', id: t.id, name: t.title, said: t.about }))];
  }
  // A country asked for in any words, as its tables can draw it: each choice as it was named or as the nearest to it.
  static country(asked: CountryDesign): { country: CountryDesign; refused: Refused[] } {
    const country: CountryDesign = {}, refused: Refused[] = [], choices = CountryDesigns.choices();
    for (const key of ['terrain', 'people', 'faith'] as const) {
      const said = asked[key];
      if (!said) { continue; }
      const word = said.toLowerCase().trim(), found = choices[key].find(c => c === word || `${c}s` === word)
        ?? this[key](word).find(c => choices[key].includes(c));
      if (found) { country[key] = found; }
      if (found !== word) {
        refused.push({ asked: said, why: this.why(key, word, choices[key]), ...found ? { nearest: found } : {} });
      }
    }
    const adventures = (asked.adventures ?? []).flatMap(said => {
      if (this.adventures().some(a => a.id === said)) { return [said]; }
      const near = new PlanMatch(this.held().filter(h => h.kind === 'adventure')).near(said, 1)[0];
      refused.push({ asked: said, why: 'no adventure of the library is called that: plan_story with nothing asked tells them all, and one that means it is asked for by its id', ...near ? { nearest: near.id } : {} });
      return near?.id ? [near.id] : [];
    });
    if (adventures.length) { country.adventures = [...new Set(adventures)].slice(0, 4); }
    return { country, refused };
  }
  private static terrain(word: string): string[] {
    return Object.keys(this.lands).filter(land => PlanMatch.words(`${land} ${this.lands[land]}`)
      .some(w => PlanMatch.words(word).includes(w)));
  }
  private static people(word: string): string[] { return word.split(/\W+/).map(w => w.replace(/s$/, '').replace(/ve$/, 'f')); }
  // By a god's name as well as by a domain's.
  private static faith(word: string): string[] {
    const god = this.god(word);
    if (god) { return god.domains; }
    return new PlanMatch(Object.entries(religion.domains).map(([id, d]) => ({ kind: 'domain', id, name: d.name, said: d.description })))
      .near(word, 5).map(d => d.id!);
  }
  private static god(word: string): { name: string; domains: string[] } | undefined {
    return Object.values(religion.deities).find(d => word.includes(d.name.toLowerCase()));
  }
  private static why(key: 'terrain' | 'people' | 'faith', word: string, choices: readonly string[]): string {
    const god = key === 'faith' && this.god(word);
    if (god) { return `${god.name} is prayed to for ${god.domains.join(', ')}; which of a faith's gods a country keeps is drawn`; }
    if (key === 'people') {
      const known = Object.values(ancestries.ancestries).some(a => word.includes(a.name.toLowerCase()));
      return `${known ? 'they keep no country of their own, and may live in one' : 'no people is called that'}; a country is kept by ${choices.join(', ')}`;
    }
    const great = key === 'terrain' ? shape.regions.find(r => PlanMatch.words(r.name).some(w => PlanMatch.words(word).includes(w))) : undefined;
    return `${great ? `${great.name} lies ${Object.keys(great.where)[0]} of the first country; ` : ''}a first country's ${key} is ${choices.join(', ')}`;
  }
  private static read<T>(path: string): T {
    return JSON.parse(readFileSync(join(NodeBundleSource.root, `data/${path}`), 'utf8')) as T;
  }
}
