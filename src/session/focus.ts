import type { CampaignView } from '../campaign-view'; import { Services, type CampaignEvent } from '../record';
import type { Operator } from 'kyr-lang';
import type { TalkLine } from '../frame/talk-lines';
import type { Owed } from '../presentation/speech-turns';
import type { Told as Opened } from '../presentation/prologue';

// What the company is attending to: the step the question is asked from (OR-1451, engine-focus.md §2). The place, or
// someone talked with (the page of their replies shown, and whether their wares are open). The session's own, never a
// world fact: no rule reads it and the Digest does not change with it. Examination, the map, the parts of a place and
// the sheets come in their own steps (OR-1452 to OR-1454); a fight, creation and the ending are derived, never set.
// At the place, the page of its rows shown past its four (the place's question, OR-1490), the first where none is said.
// owed: what the one who last spoke has yet to say, past their turn (SpeechOwed: asked for by focus:on), at either.
// armed: the grave act chosen once (OR-2802), by its command, which asks again before it is done (Grave.press): set
// by focus:arm:<command>, let go by anything else done or turned to.
// opening: a new game's opening told apart before the first place (OR-2412: the engine's step, not a client's count),
// its words as the host told them (Prologue.of), the page of it up (each beat, then whoever is met on the road), and
// whether the meeting has been answered (the page of what came of it); set by the host as it tells it
// (SessionFocus.open), turned by focus:opening:<page>, left by focus:place. A replay tells no opening: its commands
// then change nothing.
// opened (at the place): what a new game's opening told, gone on from into the first place (its beats), which the place
// does not tell again (SceneTold, OR-2413); kept across its pages, let go by anything done. The first goal is never the
// opening's (OR-5140), so the place says it.
// own (in a talk): the company's own words asked, under the one row they stand under (TalkPages.folded); set by
// focus:ask:talk:own, let go by anything done or turned to. brings: so too what somebody who would come along can do
// (TalkHire), by focus:ask:talk:brings.
// whom (trading): the kind of thing that is being bought for one of the company (TradeQuestion.whom), by
// focus:ask:trade:<kind>.
// asks (trading): whether to buy or to sell is asked first (DR-268, TradeQuestion.asked); its page is then the side.
// asking (at the place): an opener with a focus asked in place of the four (OR-1301: the speaking door's riddle, its
// words the rows), by its row's id; set by focus:ask:<id>, let go by anything done, by focus:place, or by
// focus:place:<page>, a page of the place's own (focus:page:<page> is one of what is asked).
export type Focus = { kind: 'place'; page?: number; owed?: Owed; armed?: string; opened?: Opening; asking?: string }
  | { kind: 'talk'; with: string; page: number; trading: boolean; asks?: true; own?: true; brings?: true; whom?: string; owed?: Owed;
    armed?: string }
  | { kind: 'opening'; told: Opened; page: number; answered?: boolean; owed?: Owed; armed?: string };
export interface Opening { beats: string[] }
// The conversation under way while the focus is talk: with whom, since when (the elapsed turn it opened at) and at
// what turn the last thing was done in it; its lines, the text the player saw (narration is durable); the commands put
// in it; heard, the commands that could be said before the last thing said (what is new since stands out); turned, the
// acts the place led with about them as they were turned to (those inside their talk, by command); led, the one the
// company was led to them for by a need (Promoted.want: "Talk to Clovis about a bed"). untold: the step
// whose telling the next frame adds to the lines (opening: the turning itself, which they answer; exchange: whether an
// act of the world was done, whose exchange is told).
export interface Conversation {
  with: string; since: number; at: number; lines: TalkLine[]; asked: string[]; heard?: string[]; turned: string[];
  led?: string;
  // came: it is they who came to the company, in the course of an act that was none of theirs (Focusing.comer).
  untold?: { opening: boolean; exchange: boolean; said?: string; turn?: number; came?: true };
}
// The session's commands of focus, which change no world fact and take no watch, kept as steps of the transcript so
// that a replay reaches the same focus (as follow: is).
export type FocusCommand = { kind: 'place'; page?: number } | { kind: 'talk'; with: string } | { kind: 'page'; page: number }
  | { kind: 'trade'; open: boolean; page?: number; asks?: true } | { kind: 'on' } | { kind: 'arm'; command: string }
  | { kind: 'opening'; page: number } | { kind: 'ask'; id: string; whom?: string };

export class Focusing {
  static readonly place: Focus = { kind: 'place' };
  static readonly prefix = 'focus:';
  static readonly buying = 'trade';
  // Ten-minute turns: past six hours, whatever was being said is over (as the page's conversation had held it).
  static readonly night = 36;
  static is(command: string): boolean { return command.startsWith(this.prefix); }
  // A command of the session's own, no act of the world: the focus, or an aim followed or let go.
  static own(command: string): boolean { return command.startsWith('follow:') || this.is(command); }
  // A grave act chosen once (OR-2802): the command that arms it, taking no time.
  static arm(command: string): string { return `${this.prefix}arm:${command}`; }
  // The focus with nothing armed in it, nor a talk's own words asked.
  static unarmed<F extends Focus>(focus: F): F {
    if (focus.armed === undefined && !(focus.kind === 'talk' && (focus.own || focus.brings || focus.whom))) { return focus; }
    const out: Focus = { ...focus };
    delete out.armed;
    if (out.kind === 'talk') { delete out.own; delete out.brings; delete out.whom; }
    return out as F;
  }
  // A talk whose question of buying or selling is answered, or let go.
  private static answered(focus: Extract<Focus, { kind: 'talk' }>): Extract<Focus, { kind: 'talk' }> {
    const out = { ...focus };
    delete out.asks;
    return out;
  }
  // Trade taken up: at the first side (on), at what they would buy (sell), or on which of the two first (ask); let go.
  private static readonly trades: Readonly<Record<string, { open: boolean; page?: number; asks?: true }>> = {
    on: { open: true }, sell: { open: true, page: 1 }, ask: { open: true, asks: true }, off: { open: false } };
  static parse(command: string): FocusCommand | undefined {
    const [kind, arg] = command.slice(this.prefix.length).split(/:(.*)/s);
    if (kind === 'place') { return { kind: 'place', ...arg && /^\d+$/.test(arg) ? { page: Number(arg) } : {} }; }
    if (kind === 'on' && arg === undefined) { return { kind: 'on' }; }
    if (kind === 'talk' && arg) { return { kind: 'talk', with: arg }; }
    if (kind === 'page' && /^\d+$/.test(arg ?? '')) { return { kind: 'page', page: Number(arg) }; }
    if (kind === 'trade' && arg && this.trades[arg]) { return { kind: 'trade', ...this.trades[arg] }; }
    if (kind === 'arm' && arg && !this.is(arg)) { return { kind: 'arm', command: arg }; }
    if (kind === 'opening' && /^\d+$/.test(arg ?? '')) { return { kind: 'opening', page: Number(arg) }; }
    if (kind === 'ask' && arg) {
      const [on, whom] = arg.split(/:(.*)/s);
      return { kind: 'ask', id: arg, ...on === this.buying && whom ? { whom } : {} };
    }
    return undefined;
  }
  // The first place, gone on to from the opening: what it told.
  private static opened(focus: Extract<Focus, { kind: 'opening' }>): Focus {
    return { kind: 'place', opened: { beats: focus.told.beats } };
  }
  // Whether an act offered now is someone's: spoken by them, or done with them (bound to them).
  static theirs(op: Operator | undefined, person: string): boolean {
    if (!op) { return false; }
    return op.speaker === person || Object.entries(op.bindings ?? {}).some(([k, v]) => v === person
      && !['actor', 'site'].includes(k));
  }
  // Whom an act of talk_to or take_leave is with, by the person it binds.
  static whom(op: Operator | undefined): string | undefined {
    return op?.bindings?.person ?? Object.entries(op?.bindings ?? {}).find(([k]) => !['actor', 'site'].includes(k))?.[1];
  }
  // Whether there is anything to be said to or done with someone here now: no act of theirs is offered once they have
  // gone.
  static there(campaign: CampaignView, person: string): boolean {
    return campaign.offered().some(op => this.theirs(op, person));
  }
  // What is neither said to someone nor asked of them: greeting and parting, a blow, an order to one of the company.
  private static readonly unsaid = new Set(['talk_to', 'take_leave', 'attack', ...Services.orders]);
  // Whether anything can be said to someone now that has not been: an act of theirs that is none of those, and no
  // question asked once more (recalls). With none, their talk would hold its leave alone (DR-526).
  // One who has answered the company before is turned to all the same: whoever comes back to them has a reason to
  // (TalkOver.waits), what they said to be asked again, and a counter they keep (test/small/trade-drawn).
  static sayable(campaign: CampaignView, person: string): boolean {
    return campaign.offered().some(op => this.theirs(op, person) && !this.unsaid.has(op.schema ?? '') && !op.recalls)
      || campaign.history.some(e => e.speaker === person && !this.unsaid.has(e.action.split('(')[0]!));
  }
  // Where the company stands, as the world has it.
  static where(campaign: CampaignView): string | undefined {
    return campaign.world.one('at', campaign.playerActor ?? 'party');
  }
  // Whoever has come to the company in the course of an act and asks it something (Comers, DR-390): spoken to by them,
  // by no word of the company's to them. The act they came upon says nothing to them, and answers nothing.
  private static comer(op: Operator | undefined, event: CampaignEvent, campaign: CampaignView): string | undefined {
    const player = campaign.playerActor ?? 'party';
    return campaign.changed(event).changes.flatMap(c => c.sign === '+' && c.name === 'addressed' && c.args[1] === player
      ? [c.args[0]!] : []).find(who => !this.theirs(op, who) && this.there(campaign, who));
  }
  // Whether somebody came into the company by this act: with nothing more to say, they are met
  // on its own page from then on.
  private static joined(campaign: CampaignView, person: string, event: CampaignEvent): boolean {
    return campaign.changed(event).changes.some(c => c.sign === '+' && c.name === 'travelsWith' && c.args[0] === person);
  }
  private static turnedTo(person: string, elapsed: number, { turned, led }: Pick<Conversation, 'turned' | 'led'>):
    { focus: Focus; conversation: Conversation } {
    return { focus: { kind: 'talk', with: person, page: 0, trading: false }, conversation: { with: person,
      since: elapsed, at: elapsed, lines: [], asked: [], turned, ...led ? { led } : {},
      untold: { opening: true, exchange: true } } };
  }
  // The focus after an act of the world, by its kind (Choice.does: the act's schema, never its words): talking to
  // someone opens a conversation with them, or goes on with the one under way with them; taking leave, going anywhere,
  // a fight, the end or the long silence closes it; the last thing there was to say to them (CampaignEvent.parted:
  // TalkOver) leaves its page up until something else is done; an act that is the one talked with's goes on with it
  // (asked); an act done aside (from the pack, the company's page) returns to the place. asking: what was asked
  // in place of the four and asks still (SessionFocus.asks): a wrong word pressed on the speaking door leaves the
  // company at the door.
  static after(at: { focus: Focus; conversation?: Conversation; op?: Operator; command: string; event: CampaignEvent;
    moved: boolean; fought: boolean; campaign: CampaignView; asked?: string; before: number; turned: string[];
    led?: string; heard?: string[]; asking?: string }):
    { focus: Focus; conversation?: Conversation } {
    const { focus, conversation: was, op, event, campaign } = at, schema = op?.schema;
    // Whoever is met on the road answered: the opening's page of what came of it (OR-2412), unless it is all over. Any
    // other act (a letter read out of the pack) leaves its page as it was, unless it took the company from it: the
    // answers to a gatherer up a tree had gone with her sister's letter read (OR-13436).
    if (focus.kind === 'opening') {
      const own = !!focus.told.meeting?.choices.some(c => c.command === at.command);
      return { focus: !campaign.running ? this.place : own || at.moved || at.fought
        ? { ...this.unarmed(focus), answered: true } : this.unarmed(focus) };
    }
    if (at.moved || at.fought || !campaign.running || schema === 'take_leave') { return { focus: this.place }; }
    const comer = this.comer(op, event, campaign);
    if (comer) {
      const { focus: to, conversation } = this.turnedTo(comer, event.elapsed, { turned: [] });
      return { focus: to, conversation: { ...conversation, untold: { opening: true, exchange: true, came: true } } };
    }
    if (schema === 'talk_to') {
      const person = this.whom(op);
      // Greeted by one with nothing more to say, the company stands at the place still: their word is told there, and
      // no talk is opened over its leave alone (the owner, 28 December; DR-526).
      if (!person || !this.sayable(campaign, person)) { return { focus: this.place }; }
      const to = this.turnedTo(person, event.elapsed, at);
      return focus.kind === 'talk' && focus.with === person && was
        ? { ...to, conversation: { ...was, at: event.elapsed, untold: { opening: false, exchange: true } } } : to;
    }
    if (at.asking) { return { focus: { kind: 'place', asking: at.asking } }; }
    const over = focus.kind === 'talk' && !!event.parted?.includes(focus.with);
    if (focus.kind !== 'talk' || !was || event.elapsed - at.before >= this.night || !this.theirs(op, focus.with)
      || !this.there(campaign, focus.with) || (over && this.joined(campaign, focus.with, event))) {
      return { focus: this.place };
    }
    const asked = [...was.asked, at.asked ?? at.command];
    // Trading, the trade's page stays where it was (a thing bought on its third page, the third page again).
    // The last thing there was to say to them, their answer to it is read under their face still, with the way on from
    // it or the turn back to the place (TalkQuestion.leading): the place's own page had come with it, and the next row
    // there was somebody else's (the owner, 29 December: "conversation is jumbled now"; OR-13620).
    const page = focus.trading && !over ? focus.page : 0;
    return { focus: { ...this.unarmed(focus), page, ...over ? { trading: false } : {} },
      conversation: { ...was, at: event.elapsed, asked, ...at.heard ? { heard: at.heard } : {},
        untold: { opening: !!was.untold?.opening, exchange: true } } };
  }
  // The focus after a command of its own: turned to someone (no time), back to the place, a page of the talk, the
  // wares open or shut. A talk with someone not here, or a page or the wares outside a talk, is refused.
  static turned(at: { focus: Focus; conversation?: Conversation; command: FocusCommand; campaign: CampaignView;
    turned: string[]; led?: string }): { focus: Focus; conversation?: Conversation } {
    const { command: c, campaign } = at, focus = this.unarmed(at.focus);
    // At the place, its next page of rows (the place's question: OR-1490); the first is its own (no page said).
    // What is owed of what was said is still to be asked for on any page (SpeechOwed). A page of the place's own is
    // turned to from what is asked in place of the four too, which is let go (WaysElse).
    if (focus.kind === 'place' && (c.kind === 'page' || c.kind === 'place' && c.page)) {
      return { focus: { kind: 'place', ...c.page ? { page: c.page } : {}, ...focus.owed ? { owed: focus.owed } : {},
        ...focus.opened ? { opened: focus.opened } : {}, ...c.kind === 'page' && focus.asking ? { asking: focus.asking } : {} } };
    }
    if (c.kind === 'place') { return { focus: focus.kind === 'opening' ? this.opened(focus) : this.place }; }
    // The opening's next page (OR-2412); with no opening told (a replay), nothing.
    if (c.kind === 'opening') {
      return focus.kind === 'opening' && !focus.answered ? { focus: { ...focus, page: c.page } }
        : { focus, ...at.conversation ? { conversation: at.conversation } : {} };
    }
    // A grave act chosen once: armed where the company is attending, nothing else changed.
    if (c.kind === 'arm') {
      return { focus: { ...at.focus, armed: c.command }, ...at.conversation ? { conversation: at.conversation } : {} };
    }
    if (c.kind === 'talk') {
      if (!this.there(campaign, c.with)) { throw new Error(`No one by ${c.with} is here to talk to`); }
      // Turned to again: on what is said to them, the first page.
      if (focus.kind === 'talk' && focus.with === c.with) {
        const kept = at.conversation ? { conversation: at.conversation } : {};
        return { focus: { ...this.answered(focus), page: 0, trading: false }, ...kept };
      }
      const now = campaign.elapsed;
      return { focus: { kind: 'talk', with: c.with, page: 0, trading: false }, conversation: { with: c.with, since: now,
        at: now, lines: [], asked: [], turned: at.turned, ...at.led ? { led: at.led } : {},
        untold: { opening: true, exchange: false } } };
    }
    // At the place, an opener with a focus asked in place of the four (OR-1301): the riddle's words its rows.
    if (focus.kind === 'place' && c.kind === 'ask') {
      return { focus: { kind: 'place', asking: c.id, ...focus.opened ? { opened: focus.opened } : {} } };
    }
    if (focus.kind === 'talk' && c.kind === 'ask' && ['talk:own', 'talk:brings'].includes(c.id)) {
      return { focus: { ...this.answered(focus), trading: false, ...c.id === 'talk:own' ? { own: true } : { brings: true } },
        ...at.conversation ? { conversation: at.conversation } : {} };
    }
    if (focus.kind === 'talk' && c.kind === 'ask' && c.whom) {
      return { focus: { ...this.answered(focus), trading: true, whom: c.whom },
        ...at.conversation ? { conversation: at.conversation } : {} };
    }
    if (c.kind === 'ask') { throw new Error('A focus is asked only at the place'); }
    if (focus.kind !== 'talk' || c.kind === 'on') { throw new Error('Trade is turned to only in a talk'); }
    const answered = this.answered(focus);
    return { focus: c.kind === 'page' ? { ...answered, page: c.page }
      : { ...answered, trading: c.open, page: c.page ?? 0, ...c.asks ? { asks: true as const } : {} },
    ...at.conversation ? { conversation: at.conversation } : {} };
  }
}
