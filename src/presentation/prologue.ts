import type { CampaignView } from '../campaign-view';
import type { Observation } from 'kyr-lang';
import { Conjuncts } from '../campaign/conjuncts';
import { ContestedOpening } from '../campaign/contested-opening';
import type { Act, Screen } from './screen-types';
import { FictionalTime } from '../campaign/fictional-time';
import { Typography } from './typography';
import { InstalledBy } from '../installed-by';

// What an opening told before the first place, by id: the place's telling then leaves it out (see Narrator.leaf).
export interface Opening { apart: ReadonlySet<string> }
// Whoever is met on the way in, as the opening sets them before the first place: who, what is going on with them, and
// what can be done about it, each by the command that does it (see Prologue.meeting). No likeness: the opening's page
// is narration, prose of what is perceived, and a portrait in it is a picture floated in the text (the owner's play, 1
// December, OR-6401: the pedlar drawn in a ring in the narration, his name under it off centre); whoever is present
// has their likeness among the scene's portraits of those present, once the place is come to.
export interface Meeting { who: string; name: string; text: string; choices: { label: string; command: string }[] }
// The opening as the page tells it: the chapter, and its beats in order; whoever is met on the road, if anyone; and
// what the company means to do first, said once, plainly.
// pages: what each page of it is (CN-09): a beat, and the first aim said after, are no act (the browser moves on by
// itself after a reading time, the terminal continues); the meeting is one act that matters, or several.
// on: the way on from a page read (each beat, and the first aim after), the engine's one row for every client (the
// owner's play, 27 November, OR-1682: "There's no interaction on the introduction page, even an 'okay…'"): the page
// had drawn a Continue of its own, and none on the last page while an act was pending.
// dark: told over the dark, no painting behind it (a stock opening's own first lines: Prologue.darkly).
export interface Told { title: string; beats: string[]; meeting?: Meeting; aim?: string; pages?: Pages; on: Onward;
  dark?: true }
export interface Onward { id: 'go-on'; label: string }
// What a page is to the player (the owner, 14 November: a page with one choice and no stakes had been drawn as a
// webapp button, "Go on" after the road meeting): no act at all, one act that matters, or several.
export type Page = 'none' | 'one' | 'several';
export interface Pages { beats: 'none'; meeting?: Exclude<Page, 'none'>; after: 'none' }

// A new game's opening, as a page tells it apart before the first place (the owner's OWN-17): the chapter the
// company's origin names, and a beat or two in the origin's own words for the first moment. First why the company
// came (the letter, the errand, what is owed); then the arrival, naming the town: the way in coming out of the trees,
// or for one who begins under a roof, the walk in to the shop or the shrine. Nothing is written for it: these are the
// lines the origin tells as the game opens. The place under it tells neither again (it had opened on the second beat
// word for word, shortened: the critique of the first opening), but what is there as the company comes: the life of
// the town on the way in, a trouble met there, the creditor at the counter. A campaign whose origin says nothing as it
// opens (an authored one) has no opening.
// On the way in, someone is met with something that wants deciding (the owner, 7 November: a decision on the road that
// reveals your character early): the origin's `meeting`, said near them (data/origins/prologue.kyrt), with every act
// of theirs that answers it, those its author named for them (their id's own prefix), wherever the page would show
// them, on them or on a thing of theirs. Then the first aim, plainly, once.
export class Prologue {
  static readonly arrival = 'origin__arrival';
  static readonly meetingId = 'origin__meeting';
  // The one row a page read goes on by.
  static readonly onward: Onward = { id: 'go-on', label: 'Go on…' };
  // How the log notes the first goal.
  static readonly goal = 'Your first goal: ';
  // The opening's heading: the chapter its origin names ("Coming home"), or the country's name.
  static title(campaign: CampaignView, screen: Screen): string {
    return ContestedOpening.title(campaign) ?? campaign.module.entities.find(e => /(^|__)chapter$/.test(e.type))?.name ?? screen.title.split(' — ')[0]!;
  }
  // What the wait while the world was drawn told over the dark (a stock opening's own first lines, StockOpenings.told,
  // OR-8078): the lines here that say them, left out of the first place, which goes on after them; none where none
  // is said here.
  static dark(screen: Pick<Screen, 'observed'>, beats: readonly string[]): Opening | undefined {
    const told = new Set(beats.map(b => this.plain(b)));
    const apart = screen.observed.filter(o => told.has(this.plain(o.text))).map(o => o.id);
    return apart.length ? { apart: new Set(apart) } : undefined;
  }
  // Those lines held as the opening's own pages, read until gone on from, and kept in the story as its first entry
  // (OR-10160): told only on the wait, a world drawn ahead passed it in moments and the first place left them out as
  // told, so that no page and no log had the origin's premise (the debt) nor Wenna's "Wake up" (the careful reader's
  // fourth cold run). Over the dark, as they were told while the world was drawn; none where none was told.
  static darkly(screen: Screen, told: { title: string; beats: readonly string[] } | undefined):
    { told: Told; opening: Opening } | undefined {
    if (!told?.beats.length) { return undefined; }
    const aim = screen.objectives[0];
    return { told: { title: told.title, beats: told.beats.map(b => this.said(b)), ...aim ? { aim: this.said(aim) } : {},
      pages: this.pages(), on: this.onward, dark: true },
    opening: this.dark(screen, told.beats) ?? { apart: new Set() } };
  }
  private static plain(t: string): string { return Typography.curl(FictionalTime.prose(t)).trim(); }
  static of(campaign: CampaignView, screen: Screen, title: string): { told: Told; opening: Opening } | undefined {
    const seen = new Map(screen.observed.map(o => [o.id, o.text]));
    // Why: the first of the origin's features where it begins, but the arrival (one over the hills may see the town's
    // trouble after it, which is the place's, happening as the company comes in) and the meeting on the road.
    const why = (campaign.module.observations ?? []).find(o => InstalledBy.of(o) === InstalledBy.origin
      && o.id !== this.arrival && o.id !== this.meetingId && o.aspect === 'feature' && o.anchor !== 'near' && seen.has(o.id));
    if (!why) { return undefined; }
    const way = seen.get(this.arrival), beats = [seen.get(why.id)!, ...way ? [way] : []]
      .map(t => this.said(t));
    const meeting = this.meeting(campaign, screen, seen), aim = screen.objectives[0];
    return { told: { title, beats, ...meeting ? { meeting } : {}, ...aim ? { aim: this.said(aim) } : {},
      pages: this.pages(meeting), on: this.onward },
      opening: { apart: new Set([why.id, ...way ? [this.arrival] : [], ...meeting ? [this.meetingId] : []]) } };
  }
  // What each page is: the beats and the aim after are read, not chosen; the meeting is chosen.
  static pages(meeting?: Meeting): Pages {
    return { beats: 'none', ...meeting ? { meeting: this.page(meeting.choices.length) as 'one' | 'several' } : {},
      after: 'none' };
  }
  // A page by how many acts it offers: none is no act, one is one act that matters, more is a choice among several.
  static page(acts: number): Page { return acts <= 0 ? 'none' : acts === 1 ? 'one' : 'several'; }
  // Whoever the meeting is said near, and what can be done about them now.
  private static meeting(campaign: CampaignView, screen: Screen, seen: Map<string, string>): Meeting | undefined {
    const said = (campaign.module.observations ?? []).find(o => o.id === this.meetingId && seen.has(o.id));
    const who = said && screen.people.find(p => p.id === said.place);
    if (!said || !who) { return undefined; }
    const choices: Meeting['choices'] = [];
    const own = this.answering(campaign, said);
    for (const acts of [...[...screen.people, ...screen.things].map(r => r.acts), screen.unplaced]) {
      this.answers(acts, own, choices);
    }
    if (!choices.length) { return undefined; }
    // In the order their author wrote them.
    const order = campaign.module.actions.map(a => a.id);
    choices.sort((a, b) => order.indexOf(this.id(a.command)) - order.indexOf(this.id(b.command)));
    return { who: who.id, name: who.name.split(', ')[0]!, text: this.said(seen.get(this.meetingId)!), choices };
  }
  // The acts that answer a meeting: each that makes so what the meeting is told until (not answered(party)).
  static answering(campaign: Pick<CampaignView, 'module'>, met: Pick<Observation, 'when'>): ReadonlySet<string> {
    const until = new Set(Conjuncts.of(met.when)
      .flatMap(p => p.kind === 'not' && p.value.kind === 'call' ? [p.value.name] : []));
    return new Set(campaign.module.actions.filter(a => a.success.some(c => c.kind === 'assert' && until.has(c.call.name)))
      .map(a => a.id));
  }
  // Of these acts (and those folded under them), each that answers the meeting, and open now.
  private static answers(acts: Act[], own: ReadonlySet<string>, into: Meeting['choices']) {
    for (const a of acts) {
      if (a.command && !a.disabled && own.has(a.does ?? '') && !into.some(c => c.command === a.command)) {
        into.push({ label: a.label, command: a.command });
      }
      this.answers(a.children ?? [], own, into);
    }
  }
  private static id(command: string): string { return command.replace(/\(.*$/, ''); }
  private static said(text: string): string { return Typography.curl(FictionalTime.prose(text)); }
  // The opening as the story keeps it, before anything done: under the chapter, its beats (the herb-wife's errand had
  // been told in the opening and then nowhere, the Story saying "Nothing has happened yet"). It stands apart from the
  // place it was told at, which the story heads by its own name when something is done there. The first goal is its
  // note, the log's to keep (OR-5140: it had faded in under the opening's last words, a notice told as narration).
  static entry(told: Told, screen: Screen) {
    return { id: 0, at: screen.clock, elapsed: screen.elapsed, place: `${screen.place.id}${this.mark}`,
      placeName: told.title, lines: told.beats, notes: told.aim ? [`${this.goal}${told.aim}`] : [], tone: 'note' as const,
      title: told.title };
  }
  // Whether a story's entry is its opening, and nothing done.
  static kept(entry: { place: string }): boolean { return entry.place.endsWith(this.mark); }
  private static readonly mark = '#opening';
}
