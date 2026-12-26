import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Content } from '../../content';
import { NodeBundleSource } from '../../campaign/node-bundle-source';
import { CountryDesigns } from '../../world/country-design';
import { Origins } from '../../world/origins';
import { StockOpenings } from '../../world/stock-openings';
import { WorldDrawings } from '../../world/world-drawings';
import { PlaySetup } from './play-setup';

// A generated country as a seed and a design would draw it, before anyone comes into it: so a narrator can shape the
// country a table begins in (start_session.country) and see what it holds first. Only read; the same seed and design
// at start_session draw this country again, the same.
export class PlayCountry {
  // What a narrator may say of a generated world before it is drawn: its country, and the opening a life begins in
  // (none unless named). Where a life begins, and why, is its origin: those a country offers are its preview's.
  static design() {
    return { country: CountryDesigns.choices(), openings: StockOpenings.named, adventures: this.adventures() };
  }
  // The scenarios a narrator may choose for a country (country.adventures), and what each asks of it.
  private static known?: { id: string; title: string; kind: string; wants?: Record<string, string[]> }[];
  static adventures() {
    return this.known ??= ['library', 'standing'].flatMap(index =>
      this.read(`data/scenarios/${index}.json`).scenarios.map(file => {
        const m = this.read(`data/scenarios/${file}`);
        return { id: m.id, title: m.title, kind: m.kind ?? 'adventure', ...m.context ? { wants: m.context } : {},
          ...index === 'standing' ? { standing: true } : {} };
      }));
  }
  private static read(path: string) {
    return JSON.parse(readFileSync(join(NodeBundleSource.root, path), 'utf8')) as
      { id: string; title: string; kind?: string; context?: Record<string, string[]>; scenarios: string[] };
  }
  static async draw(input: unknown) {
    const { seed, country = {} } = PlaySetup.country.parse(input);
    const refused = CountryDesigns.refused(country);
    if (refused) { throw new Error(`Invalid country: ${refused}`); }
    const source = NodeBundleSource.shared, drawing = await WorldDrawings.of(seed, source, CountryDesigns.ask(country));
    const unplaced = CountryDesigns.unplaced(country, drawing);
    if (unplaced) { throw new Error(`Invalid country: ${unplaced}`); }
    const { region, placements } = drawing;
    const origins = Origins.choices(await Origins.load(source), region, placements, Content.vocabulary())
      .map(o => ({ id: o.id, title: o.title, choice: o.choice }));
    return { seed, specified: country, name: region.name, terrain: region.terrain, people: region.ancestry,
      peoples: region.peoples ?? [region.ancestry], faith: region.domain, deity: region.deity,
      towns: region.settlements.map(s => s.name), sites: region.sites.map(s => `${s.name} (${s.kind})`),
      wonder: region.wonder.description, adventures: [...new Set(placements.map(p => p.scenario))], origins,
      start: { world: seed, country } };
  }
}
