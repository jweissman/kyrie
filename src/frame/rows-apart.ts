import { RowDepth, type Depth } from './row-depth';
import { Words } from '../presentation/words';

// Two rows of one page never read alike where their whole words differ: each says what it is that the other is not.
// "Leave an offering, and ask the god's favour for Hilary Ellery" and the same for Averne Fennick had been cut to
// "Leave an offering", twice, at one price, and which was whose was said only of the row lit (the impatient presser's
// cold play of the live village, 28 December: v3-11, P116; OR-13392). Cut alone, neither row knew of the other, so it
// is worked out here over the rows of a page together (RowDepths), from their titles: "Leave an offering for Hilary".
export class RowsApart {
  // The words that lead to what a row is done for, with or to: what tells two rows apart is said after its own.
  private static readonly leads: ReadonlySet<string> = new Set(['for', 'to', 'at', 'in', 'on', 'from', 'with', 'of', 'by',
    'into', 'under', 'over', 'about']);
  // How far before the first word that differs its leading word may stand ("for Hilary Ellery", "for Hilary Brook").
  private static readonly reach = 3;
  // The depths of a page's rows, those read alike told apart; the same ones where none are.
  static told(depths: Record<string, Depth>, rows: readonly { id: string }[]): Record<string, Depth> {
    const drawn = [...new Set(rows.flatMap(r => depths[r.id] ?? []))], apart = new Map<Depth, Depth>();
    for (const [intent, alike] of Map.groupBy(drawn, d => d.intent)) {
      const said = alike.length > 1 ? this.apart(intent, alike.map(d => d.title)) : undefined;
      if (said) { alike.forEach((d, i) => { apart.set(d, { ...d, intent: said[i]! }); }); }
    }
    return apart.size ? Object.fromEntries(Object.entries(depths).map(([id, d]) => [id, apart.get(d) ?? d])) : depths;
  }
  // Each with what is its own, by a first name where that is enough, and the one that says no more than its act as it
  // is; none where that does not tell them apart, or leaves a row too long for its line.
  private static apart(intent: string, titles: readonly string[]): string[] | undefined {
    const own = this.own(titles.map(t => RowDepth.act(t.split(' · ')[0]!).split(' ')));
    if (!own) { return undefined; }
    return [own.map(o => o && { ...o, what: Words.given(o.what) }), own]
      .map(all => all.map(o => o ? `${intent} ${o.lead} ${o.what}` : intent))
      .find(all => new Set(all).size === all.length && !all.some(s => RowDepth.wide(s)));
  }
  // What each says that the others do not, whole from the word that leads to it: nothing, of one whose words all the
  // others begin with (a favour asked for whoever asks it).
  private static own(titles: readonly string[][]): ({ lead: string; what: string } | undefined)[] | undefined {
    const first = titles[0]!;
    let head = 0, foot = 0;
    while (head < first.length && titles.every(t => t[head] === first[head])) { head++; }
    while (titles.every(t => t.length - foot > head && t.at(-1 - foot) === first.at(-1 - foot))) { foot++; }
    const more = titles.filter(t => t.length > head), leads = more.every(t => this.leads.has(t[head]!));
    const lead = leads ? head : first.slice(0, head).findLastIndex(w => this.leads.has(w));
    if (lead < 0 || head - lead > this.reach) { return undefined; }
    const own = titles.map(t => ({ lead: t[lead] ?? '', what: t.slice(lead + 1, t.length - foot).join(' ') }));
    return leads || own.every(o => o.what) ? own.map(o => o.what ? o : undefined) : undefined;
  }
}
