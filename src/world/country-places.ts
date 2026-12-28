import { DeclaredLines, ModuleSource, type Entity, type PassageSpec, type VocabularyContext } from 'kyr-lang';
import { Geography, type RegionPlan, type RegionWay } from './compose/geography';
import { WrittenKyr } from './written-kyr';

// A drawn country's rooms and ways as its writers declared them, before any of it is filed: what its kits are placed
// against (RegionHeld), and what a story bound to a quarter of a town opens off (QuarterImports). They are the values
// the writers' lines already are (ModuleSource), so nothing of the country is parsed for them.
// hearts: the place each quarter of a town is come into at, by the quarter (s1_edge).
export interface CountryPlan extends RegionPlan { hearts: Record<string, string> }
export class CountryPlaces {
  // A line that declares a place, a way or who comes in, as a value; and as Kyr, as a stock opening's rooms are
  // (StockOpenings), and every line where values are written so (ModuleSource.asText).
  private static readonly value = /"field":"(?:place|passage|company)"|\{"passage":/;
  private static readonly kyr = /^\s*(?:Place|Passage|Company) /;
  // A value a place, a way, its hours or who comes in is read from, however it is written.
  private static readonly lays = /"field":"(?:place|passage|company)"|\{"passage":|"space":|connects|travelTime/;
  private static readonly heart = /heartOf\((\w+?)_q_([a-z]+), (\w+)\)/g;
  // The country's lines by the files they are filed in, each a module's text of its own: one that declares any of
  // these as Kyr is read as Kyr, by itself, with only those of its values that lay a place or a way. The part of who
  // comes with a stock opening's five rooms is 2,500 lines, and 180 of them say where anything is: read whole for
  // them, it took 82 ms of a start, and takes 23.
  static of(files: readonly string[][], vocabulary: VocabularyContext): CountryPlan {
    const read = files.map(lines => lines.some(l => this.kyr.test(l))
      ? Geography.of(WrittenKyr.of(lines.filter(l => !ModuleSource.is(l) || this.lays.test(l)), vocabulary).module)
      : this.declared(lines));
    const company = read.find(r => r.company)?.company;
    return { places: read.flatMap(r => r.places), ways: read.flatMap(r => r.ways), ...company ? { company } : {},
      hearts: this.hearts(files.flat()) };
  }
  static hearts(lines: readonly string[]): Record<string, string> {
    return Object.fromEntries(ModuleSource.text(lines.filter(l => l.includes('heartOf')))
      .flatMap(l => [...l.matchAll(this.heart)].map(m => [`${m[1]}_${m[2]}`, m[3]!])));
  }
  private static declared(lines: readonly string[]): RegionPlan {
    const plan: RegionPlan = { places: [], ways: [] };
    for (const d of lines.flatMap(l => this.value.test(l) ? DeclaredLines.all(l) : [])) {
      const { field, value } = 'passage' in d ? { field: 'passage', value: d.passage }
        : 'field' in d ? d.field as { field: string; value: unknown } : { field: '', value: undefined };
      if (field === 'place') { plan.places.push(Geography.said(value as Entity)); }
      if (field === 'passage') { for (const way of this.gone(value as PassageSpec)) { plan.ways.push(way); } }
      if (field === 'company') { plan.company = (value as Entity).id; }
    }
    return plan;
  }
  // A passage as it is gone, each way it may be, as the language lowers one (WorldConstructs.passage).
  private static gone({ sides: [a, b], ticks = 1, oneWay }: PassageSpec): RegionWay[] {
    return [[a, b, ticks], ...oneWay ? [] : [[b, a, ticks] as RegionWay]];
  }
}
