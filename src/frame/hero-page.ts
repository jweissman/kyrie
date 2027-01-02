import { ChoiceList, type Choice } from '../presentation/choice-list';
import type { MemberRow, Screen, Waiting } from '../presentation/screen-types';
import type { View } from './menu-model';
import { SheetApart } from './sheet-apart';
import { Services } from '../record';
import { Heroes, type HeroShown } from '../presentation/hero-shown';
import { JourneyFold } from '../presentation/journey-fold';
import { FictionalTime } from '../time';
import { Words } from '../presentation/words';

// The display page of one of the company, opened by Your character (DR-377; the owner, 28 December: "a nice
// presentation or 'display' version of the character", the backstage kept for "reconfiguration"): who they are, and
// what can be turned to from it: the sheet where their gear and their skills are changed, a rehearsal, and back to the
// place. The rows are the engine's, for every client that draws the page; one that draws no page of it opens the sheet
// for it (HeroPage.sheet), whose own rail is the company's (SheetPage.rail).
// rail: the others of the company, in its order, each turned to where they are drawn and never by a row (OR-13514; the
// owner, 29 December: "smaller (and respond to being clicked on …)").
// Of somebody who has joined, all that the company has to do with them is here (OR-13999: it had been in four places):
// on what terms they are with it (terms), a talk with them, what they carry, and whether they wait or go, which is a
// page of its own (HeroPage.part), where each says what it costs. Of one who waits elsewhere, where, and the way there.
export interface HeroAsked { member: string; hero: HeroShown; terms: string[]; rows: Choice[]; rail: Choice[];
  // The terms are the whole of what is told: the page is a question, and their nature and figures are on the one above.
  asks?: true }
type Shown = Pick<Screen, 'party'> & Partial<Pick<Screen, 'people' | 'waiting' | 'exits' | 'destinations' | 'around' | 'roads'>>;
export class HeroPage {
  static readonly view = 'hero';
  static readonly change = 'hero:change';
  static readonly back = 'hero:back';
  // The page of a companion's the two acts are on.
  static readonly part = 'part';
  // The page the rest of a companion's is on, while they wait to be answered.
  static readonly rest = 'rest';
  // By the act it leads to, on the sheet as here: "Gather the company" promised companions to one who had none
  // (the blind reader, OR-12536).
  static readonly rehearse = 'Rehearse a fight';
  static of(screen: Shown, member?: string, page?: string): HeroAsked | undefined {
    const gone = screen.waiting?.find(w => w.id === member);
    if (gone) { return this.elsewhere(screen, gone); }
    const at = Math.max(0, screen.party.findIndex(m => m.id === member)), m = screen.party[at];
    const hero = m && Heroes.member(m);
    if (!hero) { return undefined; }
    const parting = !!m.terms && page === this.part;
    return { member: m.id, hero, rail: this.others(screen, m), ...!m.terms ? { terms: [], rows: this.own(screen, m) }
      : parting ? { asks: true as const, terms: [m.terms.waits, m.terms.parts], rows: this.parting(m) }
      : { terms: [m.terms.said], rows: this.companion(screen, m, page) } };
  }
  private static own(screen: Shown, m: MemberRow): Choice[] {
    return [this.changing(m), ...screen.party.some(p => p.hp > 0) ? [{ id: 'hero:company',
      label: this.rehearse, tone: 'company' as const, command: `view:company:${m.id}#${SheetApart.page(SheetApart.rehearsal)}` }] : [],
    this.away()];
  }
  private static away(command = 'view:here'): Choice { return { id: this.back, label: 'Back', tone: 'company', command }; }
  // Somebody who has joined: talked to, seen to, told to wait or parted with. One who has asked for a share is answered
  // here, where the page says that they wait to be, and the rest is a page on.
  private static companion(screen: Shown, m: MemberRow, page?: string): Choice[] {
    const name = Words.given(m.name), row = screen.people?.find(p => p.id === m.terms!.who);
    const answers = this.answers(row);
    if (answers.length && page !== this.rest) {
      return [...answers, { id: 'hero:rest', label: 'Something else…', tone: 'company',
        command: `view:hero:${m.id}#${this.rest}` }, this.away()];
    }
    const told = this.told(m).length > 0;
    return [...m.hp > 0 && row?.companion ? [{ id: `${row.id}#talk`, label: `Talk with ${name}`, tone: 'person' as const,
      command: `focus:talk:${row.id}` }] : [],
    { ...this.changing(m), label: `What ${name} carries and can do` },
    ...told || m.terms!.owing ? [{ id: 'hero:part', label: 'Wait here, or part…', tone: 'company' as const,
      command: `view:hero:${m.id}#${this.part}` }] : [],
    this.away(answers.length ? `view:hero:${m.id}` : undefined)];
  }
  // What a share asked for is answered with, each with what comes of it once, beside it.
  private static answers(row: { id: string; acts: MemberRow['acts'] } | undefined): Choice[] {
    return ChoiceList.flatten(row?.acts ?? [], row?.id ?? '', 'person')
      .filter(c => ['grant_share', 'refuse_share'].includes(c.does ?? '') && !!c.command)
      .map(({ id, label, tone, command, note }): Choice =>
        ({ id, label, tone, command: command!, ...note ? { note } : {} }));
  }
  private static told(m: MemberRow): MemberRow['acts'] {
    return m.acts.filter(a => Services.orders.has(a.does ?? '') && !!a.command);
  }
  private static parting(m: MemberRow): Choice[] {
    const t = m.terms!, name = Words.given(m.name), wait = this.told(m).find(a => a.does === 'hold_here');
    const part = this.told(m).find(a => a.does !== 'hold_here');
    return [...wait ? [{ id: 'hero:wait', label: 'Wait here', tone: 'company' as const, command: wait.command!, note: t.wait }] : [],
      ...part ? [{ id: 'hero:leave', label: `Part with ${name}`, tone: 'company' as const, command: part.command!, note: t.part }]
        : t.owing ? [{ id: 'hero:leave', label: `Part with ${name}`, tone: 'company' as const, disabled: t.owing }] : [],
      this.away(`view:hero:${m.id}`)];
  }
  // One who waits for the company: where they are, they are talked to or go on with it; else the way to them, where it
  // is known.
  private static elsewhere(screen: Shown, w: Waiting): HeroAsked {
    return { member: w.id, hero: Heroes.of(w, w.sheet), terms: [`${Words.upper(w.said)}.`], rail: this.others(screen),
      rows: [...w.here ? this.met(screen, w) : this.sought(screen, w), this.away()] };
  }
  private static met(screen: Shown, w: Waiting): Choice[] {
    const on = screen.people?.find(p => p.id === w.id)?.acts.find(a => a.does === 'call_on' && a.command);
    return [{ id: `${w.id}#talk`, label: `Talk with ${Words.given(w.name)}`, tone: 'person', command: `focus:talk:${w.id}` },
      ...on ? [{ id: 'hero:on', label: 'Go on together', tone: 'company' as const, command: on.command! }] : []];
  }
  private static sought(screen: Shown, w: Waiting): Choice[] {
    const to = JourneyFold.every(screen as Screen).find(d => d.id === w.place), label = `Go back for ${Words.given(w.name)}`;
    const next = screen.exits?.find(e => e.destination.id === w.place)?.acts.find(a => a.moves && a.command);
    return next ? [{ id: 'hero:go', label, tone: 'way', command: next.command! }] : to ? [{ id: 'hero:go', label, tone: 'way', command: `travel:${to.id}`,
      note: FictionalTime.about(to.minutes) }] : [];
  }
  // What the likeness of one of the company opens at the place: their page, whose first row is the talk with them.
  static faced({ party }: Pick<Screen, 'party'>, who: string): Choice | undefined {
    const m = party.find(x => x.terms?.who === who);
    return m && { id: `${who}#page`, label: m.name, tone: 'company', command: `view:hero:${m.id}` };
  }
  // Each who goes with the company and can be told to wait or parted with here, as the row that opens their page.
  static along(screen: Pick<Screen, 'party'>): Choice[] {
    return screen.party.flatMap(m => m.terms && this.told(m).length ? this.faced(screen, m.terms.who) ?? [] : []);
  }
  // Each by the one name there is room for at their feet, but where two of them share it.
  private static others({ party }: Shown, shown?: MemberRow): Choice[] {
    const all = party.map(p => Words.given(p.name));
    return party.map((p, i): Choice => ({ id: p.id, note: p.line, tone: 'company', command: `view:hero:${p.id}`,
      label: all.some((name, k) => k !== i && name === all[i]) ? p.name : all[i]! })).filter(c => c.id !== shown?.id);
  }
  // Where a level's development waits to be spent, said beside the row that opens the page it is spent on.
  private static changing(m: MemberRow): Choice {
    const left = m.development?.left ?? 0;
    return { id: this.change, label: 'Change gear and skills', tone: 'company', command: `view:company:${m.id}`,
      ...left ? { note: left === 1 ? 'a development to spend' : `${left} developments to spend` } : {} };
  }
  // The view a client with no page of the hero draws for it: the sheet, on the companion's own page of it where they
  // have one (SheetMenu.character).
  static sheet(view: View): View { return view === this.view ? 'company' : view; }
  static readonly hub = 'hero';
  static hubbed(screen: Shown | undefined, view: View, member?: string, page?: string): string | undefined {
    const theirs = view === this.view && !!screen && (!!screen.party.find(m => m.id === member)?.terms
      || !!screen.waiting?.some(w => w.id === member));
    return theirs ? page ? `${this.hub}>${page}` : this.hub : page;
  }
  static hubs(page: string | undefined): boolean { return page?.split('>')[0] === this.hub; }
}
