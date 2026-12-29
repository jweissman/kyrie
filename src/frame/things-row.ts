import type { Choice } from '../presentation/choice-list';
import { Typography } from '../presentation/typography';

// What there is to do at a place of more rows than two pages hold, behind one row of it, More to do here…, which names
// what it asks for one of in place of the four (OR-13261), as More ways… does for the ways: the rows the pages have no
// need to show, those with no mark first.
export class ThingsRow {
  static readonly id = 'place:things';
  static row(gathered: readonly Choice[]): Choice {
    return { id: this.id, label: 'More to do here…', tone: 'thing', command: `focus:ask:${this.id}`,
      note: gathered.map((c, i) => this.named(c, !i)).join(', ') };
  }
  static opener(gathered: readonly Choice[]): Choice | undefined {
    return gathered.length ? { ...this.row(gathered), focus: 'What do you do here?', children: [...gathered] } : undefined;
  }
  private static named(c: Choice, first: boolean): string {
    const said = Typography.plain(c.label).split(' — ')[0]!;
    return first ? said : said.replace(/^[A-Z](?=[a-z])/, x => x.toLowerCase());
  }
}
