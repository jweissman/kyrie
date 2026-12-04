import type { Campaign } from '../campaign/campaign';
import type { Act, Screen } from './screen-types';
import { FictionalTime } from '../campaign/fictional-time';
import { Typography } from './typography';
import { SettingPort } from '../ports/setting-port';

// What an opening told before the first place, by id: the place's telling then leaves it out (see Narrator.leaf).
export interface Opening { apart: ReadonlySet<string> }
// A moment of the life's forming, as the opening asks it before the first place (the owner, 5 December: "single-shot
// interactions in the prologue ... explicitly designed to reveal things character creation didn't fix"): the question
// (its `formation` entity, form_<moment>), and its answers, each by the command that does it, an act of the world that
// writes what was settled (data/origins/prologue.kyrt's formation). No likeness: no one is met; it is the life's own
// past.
export interface Moment { id: string; text: string; choices: { label: string; command: string }[] }
// The opening as the page tells it: the chapter, and its beats in order, the setting's introduction first (setting:
// how many of them are the setting's, SettingPort.introduction); the moments of the life's forming; and what the
// company means to do first, said once, plainly. Whoever is met on the way in is met in the first place, no longer
// set apart before it (the owner, 5 December: "it can't be 'you find a guy with his cart wheel in the road'").
// pages: what each page of it is (CN-09): a beat, and the first aim said after, are no act (the browser moves on by
// itself after a reading time, the terminal continues); a moment is a choice among several.
// on: the way on from a page read (each beat, and the first aim after), the engine's one row for every client (the
// owner's play, 27 November, OR-1682: "There's no interaction on the introduction page, even an 'okay…'"): the page
// had drawn a Continue of its own, and none on the last page while an act was pending.
export interface Told { title: string; beats: string[]; setting?: number; moments?: Moment[]; aim?: string;
  pages?: Pages; on: Onward }
export interface Onward { id: 'go-on'; label: string }
// What a page is to the player (the owner, 14 November: a page with one choice and no stakes had been drawn as a
// webapp button, "Go on" after the road meeting): no act at all, one act that matters, or several.
export type Page = 'none' | 'one' | 'several';
export interface Pages { beats: 'none'; moments?: Exclude<Page, 'none'>; after: 'none' }

// A new game's opening, as a page tells it apart before the first place (the owner's OWN-17): the chapter the
// company's origin names, and a beat or two in the origin's own words for the first moment. First why the company
// came (the letter, the errand, what is owed); then the arrival, naming the town: the way in coming out of the trees,
// or for one who begins under a roof, the walk in to the shop or the shrine. Nothing is written for it: these are the
// lines the origin tells as the game opens. The place under it tells neither again (it had opened on the second beat
// word for word, shortened: the critique of the first opening), but what is there as the company comes: the life of
// the town on the way in, a trouble met there, the creditor at the counter. A campaign whose origin says nothing as it
// opens (an authored one) has no opening.
// Before it, the setting's few pages (SettingPort.introduction). After it, the moments of the life's forming, each a
// choice that writes the world a fact of the life's past (Prologue.moments). Then the first aim, plainly, once. The
// meeting on the way in (data/origins/prologue.kyrt) is the first place's, met there.
export class Prologue {
  static readonly arrival = 'origin__arrival';
  static readonly meetingId = 'origin__meeting';
  // The one row a page read goes on by.
  static readonly onward: Onward = { id: 'go-on', label: 'Go on…' };
  // How the log notes the first goal.
  static readonly goal = 'Your first goal: ';
  // The opening's heading: the chapter its origin names ("Coming home"), or the country's name.
  static title(campaign: Campaign, screen: Screen): string {
    return campaign.module.entities.find(e => /(^|__)chapter$/.test(e.type))?.name ?? screen.title.split(' — ')[0]!;
  }
  static of(campaign: Campaign, screen: Screen, title: string): { told: Told; opening: Opening } | undefined {
    const seen = new Map(screen.observed.map(o => [o.id, o.text]));
    // Why: the first of the origin's features where it begins, but the arrival (one over the hills may see the town's
    // trouble after it, which is the place's, happening as the company comes in) and the meeting on the road.
    const why = (campaign.module.observations ?? []).find(o => o.id.startsWith('origin__') && o.id !== this.arrival
      && o.id !== this.meetingId && o.aspect === 'feature' && o.anchor !== 'near' && seen.has(o.id));
    if (!why) { return undefined; }
    // The setting first, glancing (data/imbar/introduction.json), so that a stray remark in play is not the first the
    // player hears of the Realm, the jewels or the Mathematical Age.
    const setting = SettingPort.introduction.map(t => this.said(t));
    const way = seen.get(this.arrival), beats = [...setting, ...[seen.get(why.id)!, ...way ? [way] : []]
      .map(t => this.said(t))];
    const moments = this.moments(campaign), aim = screen.objectives[0];
    return { told: { title, beats, ...setting.length ? { setting: setting.length } : {},
      ...moments.length ? { moments } : {}, ...aim ? { aim: this.said(aim) } : {}, pages: this.pages(moments),
      on: this.onward },
      opening: { apart: new Set([why.id, ...way ? [this.arrival] : []]) } };
  }
  // What each page is: the beats and the aim after are read, not chosen; a moment is chosen.
  static pages(moments: Moment[] = []): Pages {
    return { beats: 'none', ...moments.length ? { moments: this.page(moments[0]!.choices.length) as 'one' | 'several' }
      : {}, after: 'none' };
  }
  // A page by how many acts it offers: none is no act, one is one act that matters, more is a choice among several.
  static page(acts: number): Page { return acts <= 0 ? 'none' : acts === 1 ? 'one' : 'several'; }
  // The moments of the life's forming still to be settled, in the order written: each `formation` entity of the
  // origin's module, with every act offered now whose id begins with its own (form_trade_…), none of them the place's.
  static moments(campaign: Campaign): Moment[] {
    const order = campaign.module.actions.map(a => a.id), offered = campaign.offered();
    return campaign.module.entities.filter(e => /(^|__)formation$/.test(e.type)).flatMap(e => {
      const choices = offered.filter(op => this.id(op.id).startsWith(`${e.id}_`))
        .map(op => ({ label: op.name, command: this.id(op.id) }));
      choices.sort((x, y) => order.indexOf(x.command) - order.indexOf(y.command));
      return choices.length ? [{ id: e.id, text: this.said(e.name), choices }] : [];
    });
  }
  private static id(command: string): string { return command.replace(/\(.*$/, ''); }
  private static said(text: string): string { return Typography.curl(FictionalTime.prose(text)); }
  // The opening as the story keeps it, before anything done: under the chapter, its beats (the herb-wife's errand had
  // been told in the opening and then nowhere, the Story saying "Nothing has happened yet"). It stands apart from the
  // place it was told at, which the story heads by its own name when something is done there. The first goal is its
  // note, the log's to keep (OR-5140: it had faded in under the opening's last words, a notice told as narration).
  static entry(told: Told, screen: Screen) {
    return { id: 0, at: screen.clock, elapsed: screen.elapsed, place: `${screen.place.id}${this.mark}`,
      placeName: told.title, lines: told.beats.slice(told.setting ?? 0), notes: told.aim ? [`${this.goal}${told.aim}`] : [], tone: 'note' as const,
      title: told.title };
  }
  // Whether a story's entry is its opening, and nothing done.
  static kept(entry: { place: string }): boolean { return entry.place.endsWith(this.mark); }
  private static readonly mark = '#opening';
}
