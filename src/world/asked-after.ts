import text from '../../data/origins/reference.kyrt' with { type: 'text' };
import { KyrTemplates, type KyrSection } from './kyr-template';
import type { OriginBound } from './origins';
import type { Region, Settlement } from './region-writer';
import { Village } from './village';
import { VillageFolk } from './village-folk';

type Imports = OriginBound['imports'];
// What the rows are written for: the country and its village, what the life has come to do (its fact, in the origin's
// own module), and the place that leads to.
interface Reason { region: Region; settlement: Settlement; meant: string; place: string }

// Whom a life begun in the village can ask about what it has come for, and what each of them says (OR-13470;
// data/origins/reference.kyrt's asks): one row each, written into the origin's own module, with whoever it is asked of
// imported.
export class AskedAfter {
  static readonly template = KyrTemplates.parse(text);
  // Those of the village with a word to say of an origin, by what the template calls them.
  static sections(origin: string): KyrSection[] {
    return this.template.sections.filter(x => x.group === `asks_${origin}` && x.option !== x.group);
  }
  // What they are asked about, in the row's words ("your sister").
  static about(origin: string): string {
    return KyrTemplates.said(this.template.sections.filter(x => x.group === `asks_${origin}`), 'about')[0]!;
  }
  static of(origin: string, at: Reason): { lines: string; imports: Imports } {
    const sections = this.sections(origin);
    const imports: Imports = Object.fromEntries(sections.map(x =>
      [x.option, [`region.${this.who(at.region, at.settlement, x.option)}`, 'group']]));
    return { lines: sections.map(x => this.row(x, { ...at, about: this.about(origin) })).join(''), imports };
  }
  private static row(section: KyrSection, { meant, place, about }: Reason & { about: string }): string {
    const who = section.option, lines = section.lines.join('\n');
    const values = { who, meant, place, about, church: who === 'priest' ? who : '',
      teller: ['priest', 'trader'].includes(who) ? who : '',
      open: `undertakes(actor, ${meant}) and not knows(actor, ${who}_word)`,
      says: /\bSays ("(?:[^"\\]|\\.)*")/.exec(lines)![1]! };
    return [KyrTemplates.written(this.template, 'asks', values), ...KyrTemplates.fill(section.lines, values), '']
      .join('\n');
  }
  // Somebody as the country has them: whoever keeps a place of the village, or waits on the ledge past its crypt; or
  // one of those who would come along, by what the village's template calls them.
  private static who(region: Region, s: Settlement, called: string): string {
    const kept: Record<string, string> = { priest: `${s.id}_priest`, mender: `${s.id}_innkeeper`,
      trader: `${s.id}_merchant`, smith: `${s.id}_smith`, ledge: Village.ledge(s) };
    return kept[called] ?? VillageFolk.of(region, s).find(x => x.section.option === called)!.id;
  }
}
