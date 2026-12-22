import type { Module } from 'kyr-lang';
import { InstalledBy } from '../installed-by';
import { ChoiceIds } from './choice-ids';
import { GlanceLines } from './glance-lines';
import type { Candidate } from './promotion';
import { SceneBudget, type BudgetLine, type Budgeted } from './scene-budget';
import type { Screen } from './screen-types';

// The company's charge at the opening (doc/design/first-hour-beats.md (archived: docs-prune-2026-12-28), 0–30 s, "the
// image and the wrong"): the first
// turn tells only the incident, what the company has come into and has in its hands, and leads only with what answers
// it. The charge is the origin's own and the first aim's installation's (the held drove's), by
// what installed each, never by the words: Bran taken, the tally-stick at your feet, Owain, the customs-house door.
// Everything else on the first place (the town's notices, its salter, the boat-builder, the tinker, the pump) is the
// place's, kept for the second turn or a deliberate look. Cold play 9's first turn had told 27 lines and led with the
// tinker's daughter beside Owain; cold play 4's "the opening hides its own situation".
// What it asks of the campaign: what is declared, and what has been done.
type At = { module: Module; history: readonly { action: string }[] };
export class Charge {
  static readonly origin = InstalledBy.origin; static readonly arrival = 'origin__arrival';
  static readonly meeting = 'origin__meeting';
  // The opening is the game before anything is done in it: a page drawn without what was last done (serve's, a look)
  // is not one.
  // So is a game in which nothing has been done but turning to someone and from them: what the opening charged the
  // company with survives a conversation opened and closed, until its act is done (OR-303: turned to Nest, the gold on
  // "Ask Nest what is wrong with the sea-gate" had gone, nothing done that it promised).
  static opening(campaign: { history: readonly { action: string }[] }): boolean {
    return campaign.history.every(e => Charge.attention.test(e.action));
  }
  static readonly attention = /^(talk_to|take_leave)\(/;
  // Whether a page is the opening's: its first, or one only turned to someone on since (see opening).
  static stands(arrival: string, campaign: { history: readonly { action: string }[] }): boolean {
    return (arrival === 'opening' || arrival === 'stay') && Charge.opening(campaign);
  }
  private constructor(private readonly campaign: At, private readonly of: ReadonlySet<string>) {}
  // The charge of the opening as it stands, by the installations it is: the origin's, and the first aim's, where the
  // origin brings the company into a situation of the world's own (the held drove); none where the first aim is the
  // origin's or the country's (kite's road home), nor where the opening is a meeting on the road (kite's carter), told
  // as the opening's pages tell it.
  // The situation is the first aim's of the world's own, wherever it stands among the aims: with the weir life's own
  // errand held first (OR-247), the sea-gate's aim was second, the charge was taken for none, and the first page led
  // with the tinker's daughter and the notice in its place (OR-261).
  static at(campaign: At, screen: Pick<Screen, 'aims' | 'observed' | 'place'>): Charge | undefined {
    const aims = new Map(campaign.module.objectives?.map(o => [o.id, InstalledBy.of(o)]));
    const first = (screen.aims ?? []).map(a => aims.get(a.id))
      .find(x => !!x && ![Charge.origin, InstalledBy.country].includes(x));
    // An origin to tell it by (a campaign or a small world of one module has none), and no meeting on the road. Or,
    // the first aim's own installation telling a place not its own, where the life begins: a stock opening's, whose
    // first room holds no line of the origin's (the oubliette's dark: the gear taken and Wenna's threat had been held
    // for a deliberate look under the three sentences the dark and "you can hear Wenna" filled; careful-reader-v3-2,
    // OR-10040).
    if (!first || screen.observed.some(o => o.id === Charge.meeting)) { return undefined; }
    const by = Charge.said(campaign, screen.observed), here = Charge.whose(campaign, screen.place?.id);
    const opening = by.has(first) && here !== first;
    return by.has(Charge.origin) || opening ? new Charge(campaign, new Set([Charge.origin, first])) : undefined;
  }
  // Whose the lines told of a place are: each told of a variable's instance (glow@lamp) its declaration's.
  private static said(campaign: At, lines: readonly { id: string }[]): ReadonlySet<string | undefined> {
    return new Set(lines.map(l => Charge.lineOf(campaign, l.id)));
  }
  private static lineOf(campaign: At, id: string): string | undefined {
    return InstalledBy.of(GlanceLines.def(GlanceLines.defs(campaign.module), id)) ?? Charge.whose(campaign, id);
  }
  private static whose(campaign: At, id: string | undefined): string | undefined {
    return id === undefined ? undefined : InstalledBy.entity(campaign.module, id);
  }
  // Whether a line, or someone, somewhere or something, is the charge's.
  line(id: string): boolean { return this.has(Charge.lineOf(this.campaign, id)); }
  thing(id: string | undefined): boolean { return this.has(Charge.whose(this.campaign, id)); }
  private has(whose: string | undefined): boolean { return !!whose && this.of.has(whose); }
  // Whether a row is the charge's: whom or what it is of, where it sets out for, or the act it does, its own
  // or done to something of the charge's. The act is asked of its declaration (does): a row's command may name
  // the act alone (a match struck), with nobody bound in it.
  private row(c: Candidate): boolean {
    const act = c.does && this.campaign.module.actions.find(a => a.id === c.does);
    return this.thing(c.subject) || this.thing(ChoiceIds.journey(c.choice))
      || !!act && this.has(act.identity?.installation) || Object.values(c.binds ?? {}).some(id => this.thing(id));
  }
  // What the opening tells and what it keeps for later, in order; all of it where none is the charge's (an authored
  // campaign with no origin), so a place is never told empty.
  split<T extends { id: string }>(lines: T[]): { told: T[]; kept: T[] } {
    const told = lines.filter(l => this.line(l.id));
    return told.length ? { told, kept: lines.filter(l => !told.includes(l)) } : { told: lines, kept: [] };
  }
  // The opening's glance: the charge's paragraphs, told whole, not held to the glance's three sentences (the incident
  // had been cut to "Porthalen came at first light", the rest held), and no one else's doings; the rest of the place
  // held for a look, after what the budget holds. Undefined where all of it is the charge's.
  static first(at: { campaign: At; told?: unknown; screen: Screen },
    lines: { id: string; text: string }[], presence: string[],
    paragraphs: (lines: { id: string; text: string }[]) => { text: string }[]): Opening | undefined {
    if (at.told || !Charge.opening(at.campaign)) { return undefined; }
    const screen = at.screen, charge = Charge.at(at.campaign, screen);
    if (!charge) { return undefined; }
    const { told, kept } = charge.split(lines);
    if (!kept.length) { return undefined; }
    // Why the company came before how it came in, as the opening's pages tell them (see Prologue).
    told.sort((a, b) => charge.rank(a.id) - charge.rank(b.id));
    // Of who and what is about, only the charge's (the stick on the cobbles, Owain watching the door).
    const ours = new Set(screen.observed.filter(o => charge.line(o.id)).map(o => o.text));
    const near = presence.filter(p => ours.has(p));
    // Each told whole, as a clue is (a bearing, in the budget's words).
    const said = [...paragraphs(told).map(p => p.text), ...near].map((text): BudgetLine => ({ text, kind: 'bearing' }));
    return { budget: SceneBudget.compose(said, 0),
      later: [...paragraphs(kept).map(p => p.text), ...presence.filter(p => !near.includes(p))] };
  }
  // Each thing to do once among the four at the opening: the aim's follow and the talk it leads to had both said "Ask
  // Owain how many head came down". The follow, which carries the aim, is kept.
  static once<A extends { choice: string; label: string; for?: string; words?: Record<string, string> }>(acts: A[],
    opening: boolean): A[] {
    if (!opening) { return acts; }
    const followed = new Set(acts.filter(a => a.choice.startsWith('follow:')).map(a => a.label));
    return acts.filter(a => a.choice.startsWith('follow:')
      || !followed.has(a.for && a.words?.[a.for] ? a.words[a.for]! : a.label));
  }
  private rank(id: string): number {
    return id === Charge.arrival ? 1 : Charge.lineOf(this.campaign, id) === Charge.origin ? 0 : 2;
  }
  static held<G extends { held: string[] }>(glanced: G, first: Opening | undefined): G {
    return first ? { ...glanced, held: [...glanced.held, ...first.later] } : glanced;
  }
  // What the opening leads with: only what answers the charge (the stick, Owain, the customs-house), where any does.
  // One way among them, the first the charge names (the customs-house, not the pens as well): the rest of the town's
  // ways are the second turn's. What the incident puts in the company's hands (the tally-stick at your feet) is named
  // by it, and led with as what the charge names, though nothing else would lead with it.
  static acts(cands: Candidate[], at: { campaign: At; screen: Screen; arrival: string }): Candidate[] {
    const charge = Charge.stands(at.arrival, at.campaign) ? Charge.at(at.campaign, at.screen) : undefined;
    if (!charge) { return cands; }
    const ours = cands.filter(c => charge.row(c));
    const way = ours.find(c => c.exit);
    return ours.length ? ours.filter(c => !c.exit || c === way)
      .map(c => c.whys.some(w => w !== 'talking') || Charge.whose(at.campaign, c.subject) !== Charge.origin ? c
        : { ...c, whys: [...c.whys, 'named' as const] }) : cands;
  }
}
interface Opening { budget: Budgeted; later: string[] }
