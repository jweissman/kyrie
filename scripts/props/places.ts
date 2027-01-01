import { courts, TownCourts } from '../../src/topology/city/town-courts';
import type { PlaceBook, Quarter, StructureFixture } from 'kyr-cartographer';
import { readFileSync } from 'node:fs';
import places from '../../data/generation/places.json';
import { CityWards } from '../../src/topology/city/city-wards';
import { subjects, type Use } from './tags';
import type { Item, Selection } from './inventory';

interface Cell { copies: number; kinds: Record<string, number> }
interface Sample { name: string; source: string; cells: Record<Use, Cell> }
type Tally = Record<string, number>;

export class Places {
  static readonly uses = Object.keys(subjects) as Use[];
  static of(items: readonly Item[]): Sample[] {
    const base = new Map(items.filter(i => i.group === 'fixture').map(i => [i.id, i.use]));
    return [
      this.count('Stately home', 'Manor', this.read(['manor']), base),
      this.count('Temples', 'Forge, grove, nave and tide', this.read(['forge', 'grove', 'nave', 'tide']), base),
      this.count('Palace', 'Cartographer reference layout', this.read(['palace'], true), base),
      this.count('City quarter', 'Market and gatehouse · city 180', this.market(), base),
      ...(Object.keys(courts) as Quarter[]).map(id => this.count(courts[id].name,
        'Court study · ' + id, this.tally(TownCourts.record(id).fixtures), base)),
    ];
  }
  private static market(): Tally {
    const city = CityWards.city(places.city as unknown as PlaceBook, 'city 180');
    return this.tally(city.record('two', [17, 11], [2, 1]).fixtures);
  }
  private static tally(fixtures: readonly StructureFixture[], counts: Tally = {}): Tally {
    for (const { kind } of fixtures) { counts[kind] = (counts[kind] ?? 0) + 1; }
    return counts;
  }
  private static read(ids: string[], reference = false): Tally {
    const root = reference ? 'packages/kyr-cartographer/test/structures' : 'data/structures';
    const counts: Tally = {};
    for (const id of ids) {
      const url = new URL(`../../${root}/${id}.json`, import.meta.url);
      const { fixtures } = JSON.parse(readFileSync(url, 'utf8')) as { fixtures: StructureFixture[] };
      this.tally(fixtures, counts);
    }
    return counts;
  }
  private static count(name: string, source: string, counts: Tally, base: ReadonlyMap<string, Use>): Sample {
    const cells = Object.fromEntries(this.uses.map(k => [k, { copies: 0, kinds: {} }])) as Sample['cells'];
    for (const [kind, n] of Object.entries(counts)) {
      const use = base.get(kind);
      if (!use) { throw new Error(`Unclassified fixture in ${name}: ${kind}`); }
      cells[use].copies += n;
      cells[use].kinds[kind] = n;
    }
    return { name, source, cells };
  }
  static report(items: readonly Selection[]): string {
    const lines = ['Distinct fixture kinds / placements, including grounds', 'Place | ' + this.uses.join(' | ') + ' | Sample'];
    const samples = this.of(items);
    for (const sample of samples) {
      const cells = this.uses.map(k => sample.cells[k]).map(c => `${Object.keys(c.kinds).length}/${c.copies}`);
      lines.push([sample.name, ...cells, sample.source].join(' | '));
    }
    for (const use of this.uses) {
      const spare = items.filter(i => i.group === 'fixture' && i.use === use &&
        samples.every(s => !s.cells[use].kinds[i.id]));
      lines.push(`\n${use} · absent from these samples\n${spare.map(i => i.id).join(' ')}`);
    }
    const fixtures = items.filter(i => i.group === 'fixture');
    lines.push('\nVisual role | Kinds | Absent from samples | Of those, shown in studies');
    for (const role of new Set(fixtures.map(i => i.role))) {
      const kinds = fixtures.filter(i => i.role === role);
      const missing = kinds.filter(i => samples.every(s => !s.cells[i.use].kinds[i.id]));
      lines.push([role, kinds.length, missing.length, missing.filter(i => i.studies.length).length].join(' | '));
    }
    return lines.join('\n');
  }
}
