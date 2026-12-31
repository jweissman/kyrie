import type { EnginePage, PageRow } from './opening-pages';
import { PartyAside, type Asided, type AsideMember, type AsideShown } from './party-aside';

// The page of how the company stands (DR-630; the owner, 30 December, of the aside in the Spectrum: "we just _do
// without_ the hamburger or aside menu entirely"): all that the party's aside holds, as a page of the engine's for a
// client that draws no aside. Made of the aside itself (PartyAside.of), so that the two never say different things:
// its words the hour, the light, the food, the coin, the floor, the aim and what is known hereabouts; its rows the
// company, the aims, the map where it is had, and Options, four at most. It is left by no row but the way back every
// page has (away). In a fight nothing is opened from it but Options, as from the aside.
export type StandingAt = 'first' | 'company';
export class StandingPage {
  static readonly named = 'How you stand';
  // The rows of the company's page, its way back not counted among them (away).
  static readonly most = 4;
  static readonly away: PageRow = { id: 'back', label: 'Back', act: { kind: 'standing', at: 'away' } };
  static of(frame: Asided, at: StandingAt = 'first'): EnginePage {
    const shown = PartyAside.of(frame), gone = shown.followers.some(f => f.opens);
    const many = (shown.members.length > 1 || gone) && shown.members.some(m => m.opens);
    return at === 'company' && many ? this.company(shown) : this.first(frame, shown, many);
  }
  private static first(frame: Asided, a: AsideShown, many: boolean): EnginePage {
    const lead = a.members[0], map = PartyAside.land(frame);
    const rows: PageRow[] = [
      ...many ? [{ id: 'company', label: 'The company', act: { kind: 'standing', at: 'company' } as const,
        aside: this.hurt(a.members) }]
        : lead?.opens ? [this.opens(lead.opens.command!, 'character', 'Your character')] : [],
      ...a.aim?.opens ? [this.opens(a.aim.opens.command!, 'aims', 'Your aims')] : [],
      ...map ? [this.opens(map.command!, 'map', map.label)] : [],
      ...a.foot.filter(r => r.act.kind === 'options')];
    // Where the company has a page of its own, its members are said there; and where the map is a row, what is known
    // hereabouts is.
    return this.page(this.named, rows, PartyAside.lines({ ...a, ...many ? { members: [], followers: [] } : {},
      ...map ? { hex: undefined } : {} }), this.away);
  }
  // Each of the company a row, with how they are beside the name; whoever waits for them somewhere a row while there is
  // room, with where; and whoever follows them said over the rows.
  private static company(a: AsideShown): EnginePage {
    const rows = a.members.flatMap(m => m.opens
      ? [{ ...this.opens(m.opens.command!, `member:${m.id}`, m.name), aside: PartyAside.said(m) }] : []);
    const waiting = a.followers.filter(f => f.opens).slice(0, Math.max(0, this.most - rows.length));
    const away = waiting.map(f => ({ ...this.opens(f.opens!.command!, `waiting:${f.id}`, f.name), aside: f.said }));
    const along = PartyAside.lines({ ...a, followers: a.followers.filter(f => !waiting.includes(f)),
      when: undefined, members: [], facts: [], floor: undefined, aim: undefined, hex: undefined });
    return this.page('The company', [...rows, ...away], along, { ...this.away, act: { kind: 'standing', at: 'first' } });
  }
  private static page(ask: string, rows: PageRow[], report: string[], away: PageRow): EnginePage {
    return { id: 'standing', ask, chosen: rows[0]?.id ?? '', rows, report, away, hints: { backdrop: 'dark' } };
  }
  private static opens(command: string, id: string, label: string): PageRow {
    return { id, label, act: { kind: 'opens', command } };
  }
  // Who of them is not whole, for the row that opens them all.
  private static hurt(members: readonly AsideMember[]): string {
    const ill = members.filter(m => m.down || m.hurt || m.ails.length).map(m => `${m.name}: ${PartyAside.how(m)}`);
    return ill.length ? ill.join('; ') : 'all unhurt';
  }
}
