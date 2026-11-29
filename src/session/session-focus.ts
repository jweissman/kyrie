import type { Campaign, CampaignEvent } from '../campaign/campaign';
import type { Frame } from '../creation/protocol';
import type { Question } from '../frame/talk-question';
import type { TalkLine } from '../frame/talk-lines';
import type { Operator } from 'kyr-lang';
import { Focusing, type Focus, type Conversation } from './focus';
import type { Owed } from '../presentation/speech-turns';
import type { Leaf } from '../presentation/narrator';
import type { Unread } from '../presentation/place-look';

// The session's focus and the conversation under way (OR-1451, engine-focus.md §2 and §3), kept by the session beside
// its steps: set by its own commands (focus:…) and by the kind of each act of the world. Each client tells it the
// frame it draws and the question asked of it (QuestionAsked.settle, src/frame): the conversation's lines are told from
// that frame's exchange, once a step, and the question is what was there to say before the next thing said.
export interface Focused { focus: Focus; conversation?: Conversation }
// An act about to be done, as the focus reads it after it (see ahead).
export interface Ahead { op?: Operator; at?: string; elapsed: number; heard?: string[] }
// The frame last told (its screen and glance) and the question asked of it.
export interface Told { screen: Frame['screen']; glance: Frame['leaf']['glance']; question: Question }
export class SessionFocus {
  private now: Focused = { focus: Focusing.place };
  // What was there when the company turned to someone, and the words of what was then said.
  private seen?: Told;
  // An act of the world done, and no frame told of it yet (see owe).
  private fresh = false;
  // What the glance on coming here left unread, and where the company has looked about while it stays (PlaceLook).
  private unread?: Unread;
  private looked?: string;
  constructor(kept?: Focused) { if (kept) { this.now = structuredClone(kept); } }
  get focus(): Focus { return this.now.focus; }
  get conversation(): Conversation | undefined { return this.now.conversation; }
  get kept(): Focused { return structuredClone(this.now); }
  // The focus and the conversation as they stand, one value until either changes (each change makes a new one): what
  // the player's revision reads of the session (PlayerRevision.attend), compared by identity. Never to be changed.
  get state(): Focused { return this.now; }
  get before(): Told | undefined { return this.seen; }
  // A command of its own (focus:…): no time, no world fact. Asked to go on, the turn said (SpeechOwed).
  command(command: string, campaign: Campaign): string | undefined {
    const parsed = Focusing.parse(command);
    if (!parsed) { throw new Error(`Unknown focus: ${command}`); }
    if (parsed.kind === 'on') { return this.on(); }
    const turned = parsed.kind === 'talk' ? this.turned(parsed.with) : [];
    this.now = Focusing.turned({ ...this.now, command: parsed, campaign, turned });
    return parsed.kind === 'look' ? this.look() : undefined;
  }
  // The glance of a frame told (QuestionAsked.settle): what it leaves unread on coming somewhere, kept while the
  // company stays (an act done there holds the whole place, and leaves what was unread as it was), let go elsewhere;
  // looked about, not again until the company has been elsewhere.
  glanced(place: string, at: number, glanced: Leaf['glanced']): void {
    if (this.looked !== undefined && this.looked !== place) { this.looked = undefined; }
    const now = SessionFocus.unread(place, at, glanced);
    if (now && this.looked !== place) { this.unread = now; return; }
    if (this.unread?.place !== place) { this.unread = undefined; }
  }
  // Whether the place's question offers looking about: something left unread, at the place.
  get unlooked(): boolean { return !!this.unread && this.now.focus.kind === 'place'; }
  // Looked about: the place's telling whole, said once.
  private look(): string | undefined {
    const u = this.unread;
    if (!u) { return undefined; }
    this.looked = u.place;
    this.unread = undefined;
    return u.lines.join('\n\n');
  }
  // What a glance leaves unread: the place's telling whole (what it tells at a glance and what it holds), where it
  // holds any of it back on coming here; nothing after something done where the company stands (Leaf.glanced's
  // stayed), whose glance holds the whole place only so as not to tell it again over the act. Said a paragraph to a
  // blank line (PlaceLook.paragraphs).
  private static unread(place: string, at: number, glanced: Leaf['glanced']): Unread | undefined {
    if (!glanced || glanced.stayed || !glanced.held.length) { return undefined; }
    return { place, at, lines: [...glanced.situation, ...glanced.held] };
  }
  // The grave act chosen once, or nothing armed (see PlaySession.arm).
  arm(command: string | undefined): void {
    const focus = Focusing.unarmed(this.now.focus);
    if (command === this.now.focus.armed) { return; }
    this.now = { ...this.now, focus: command ? { ...focus, armed: command } : focus };
  }
  // What the one who last spoke had yet to say, as the frame told after an act of the world owes it: taken once, by
  // the first frame told after the act (a frame told again for a command of the focus owes nothing new).
  owe(owed: Owed | undefined): void {
    if (!this.fresh) { return; }
    this.fresh = false;
    if (owed) { this.now = { ...this.now, focus: { ...this.now.focus, owed } }; }
  }
  // Asked to go on: their next turn, said (in their talk, among its lines), and what is left owed. Nothing owed (a
  // replay, which tells no frame), nothing is said.
  private on(): string | undefined {
    const { focus, conversation: c } = this.now, owed = focus.owed;
    if (!owed) {
      if (focus.armed !== undefined) { this.now = { ...this.now, focus: Focusing.unarmed(focus) }; }
      return undefined;
    }
    const [said, ...turns] = owed.turns, rest = SessionFocus.bare(Focusing.unarmed(focus));
    if (!said) { this.now = { ...this.now, focus: rest }; return undefined; }
    const theirs = c && focus.kind === 'talk' && focus.with === owed.with;
    const lines: TalkLine[] = [{ kind: 'you', text: owed.said }, { kind: 'speech', text: said }];
    this.now = { focus: turns.length ? { ...rest, owed: { ...owed, turns } } : rest,
      ...c ? { conversation: theirs ? { ...c, lines: [...c.lines, ...lines] } : c } : {} };
    return said;
  }
  private static bare(focus: Focus): Focus {
    const out = { ...focus };
    delete out.owed;
    return out;
  }
  // What the act about to be done is, as the focus reads it after: the act, where the company stands, how long since,
  // and (in a talk) what could be said to them as the question last asked had it.
  ahead(campaign: Campaign, id: string): Ahead {
    const heard = this.now.focus.kind === 'talk' ? this.seen?.question.talk?.rows.flatMap(r => r.command ?? [])
      : undefined;
    const op = campaign.operator(id) ?? campaign.offered().find(o => o.id === id);
    return { ...op ? { op } : {}, at: Focusing.where(campaign), elapsed: campaign.tickState.current.elapsed,
      ...heard ? { heard } : {} };
  }
  // After an act of the world: the focus its kind sets, and its words, for the lines. fought: whether a fight was
  // fought in it.
  after(campaign: Campaign, act: { command: string; event: CampaignEvent; ahead: Ahead; fought: boolean }): void {
    const { op, at, elapsed, heard } = act.ahead, moved = at !== Focusing.where(campaign);
    const person = op?.schema === 'talk_to' ? Focusing.whom(op) : undefined;
    const row = this.seen?.question.talk?.rows.find(r => r.command === act.command), said = row?.label;
    const next = Focusing.after({ ...this.now, ...op ? { op } : {}, command: act.command, event: act.event, moved,
      fought: act.fought, campaign, before: elapsed, turned: person ? this.turned(person) : [],
      ...row ? { asked: row.id } : {}, ...heard ? { heard } : {} });
    const kept = { ...next, focus: SessionFocus.bare(next.focus) };
    this.now = kept.conversation?.untold && said
      ? { ...kept, conversation: { ...kept.conversation, untold: { ...kept.conversation.untold, said } } } : kept;
    this.fresh = true;
  }
  // The lines a frame told the step untold with, added to the conversation.
  told(lines: TalkLine[]): void {
    const c = this.now.conversation;
    if (!c) { return; }
    const rest = { ...c, lines: [...c.lines, ...lines] };
    delete rest.untold;
    this.now = { ...this.now, conversation: rest };
  }
  // The question asked of a frame told: kept as what was there; a talk whose subject is gone is over, here, once.
  asked(told: Told): void {
    if (told.question.focus.kind !== this.now.focus.kind) { this.now = { focus: told.question.focus }; }
    this.seen = told;
  }
  // What the place led with about someone as the company turned to them: the acts inside their talk, by command.
  private turned(person: string): string[] {
    return (this.seen?.glance?.acts ?? []).filter(a => a.subject === person)
      .flatMap(a => (a.inside ?? []).map(x => x.command));
  }
}
