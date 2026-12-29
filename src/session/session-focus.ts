import type { CampaignView } from '../campaign-view'; import type { CampaignEvent } from '../record';
import type { Frame } from '../creation/protocol';
import type { Question } from '../frame/talk-question';
import type { ThingsTold } from '../frame/rows-told';
import type { TalkLine } from '../frame/talk-lines';
import type { Operator } from 'kyr-lang';
import { Focusing, type Focus, type Conversation } from './focus';
import { FourAsks } from '../presentation/four-asks';
import { SpeechOwed } from '../presentation/speech-owed';
import type { Owed } from '../presentation/speech-turns';
import type { Told as Opened } from '../presentation/prologue';

// The session's focus and the conversation under way (OR-1451, engine-focus.md §2 and §3), kept by the session beside
// its steps: set by its own commands (focus:…) and by the kind of each act of the world. Each client tells it the
// frame it draws and the question asked of it (QuestionAsked.settle, src/frame): the conversation's lines are told from
// that frame's exchange, once a step, and the question is what was there to say before the next thing said.
export interface Focused { focus: Focus; conversation?: Conversation }
// An act about to be done, as the focus reads it after it (see ahead).
export interface Ahead { op?: Operator; at?: string; elapsed: number; heard?: string[] }
// The frame last told (its screen and glance) and the question asked of it; and which of the place's things have been
// told of in this stay (RowsTold).
export interface Told { screen: Frame['screen']; glance: Frame['leaf']['glance']; question: Question; things?: ThingsTold }
export class SessionFocus {
  private now: Focused = { focus: Focusing.place };
  // What was there when the company turned to someone, and the words of what was then said.
  private seen?: Told;
  // An act of the world done, and no frame told of it yet (see owe).
  private fresh = false;
  constructor(kept?: Focused) { if (kept) { this.now = structuredClone(kept); } }
  get focus(): Focus { return this.now.focus; }
  get conversation(): Conversation | undefined { return this.now.conversation; }
  get kept(): Focused { return structuredClone(this.now); }
  // The focus and the conversation as they stand, one value until either changes (each change makes a new one): what
  // the player's revision reads of the session (PlayerRevision.attend), compared by identity. Never to be changed.
  get state(): Focused { return this.now; }
  get before(): Told | undefined { return this.seen; }
  // As it stands, to be taken back to (PlaySession.mark): its values are replaced when they change, never changed where
  // they lie, so they are held as they are.
  mark() { return { now: this.now, seen: this.seen, fresh: this.fresh }; }
  back(mark: ReturnType<SessionFocus['mark']>) { ({ now: this.now, seen: this.seen, fresh: this.fresh } = mark); }
  // The word one of the four the place's question last asked says once the talk its command opens is open (FourAsks,
  // OR-2324: "Ask Owain how many head came down" asks it at one press), or none. Only a talk begun (talk_to): turning
  // back to someone already talked with (focus:talk) says nothing of itself.
  then(command: string): string | undefined {
    const seen = this.seen;
    return this.now.focus.kind === 'place' && seen && command.startsWith('talk_to(') ? FourAsks.after({ ...seen.glance ? { glance: seen.glance } : {},
      screen: seen.screen, ...seen.question.place ? { place: seen.question.place } : {} }, command) : undefined;
  }
  // A command of its own (focus:…): no time, no world fact. Asked to go on, the turn said (SpeechOwed).
  command(command: string, campaign: CampaignView): string | undefined {
    const parsed = Focusing.parse(command);
    if (!parsed) { throw new Error(`Unknown focus: ${command}`); }
    if (parsed.kind === 'on') { return this.on(); }
    const turned = parsed.kind === 'talk' ? this.turned(parsed.with) : { turned: [] };
    this.now = Focusing.turned({ ...this.now, command: parsed, campaign, ...turned });
    return undefined;
  }
  // A new game's opening told apart, its first page up (OR-2412): the host's, as it tells it; told again (a frame
  // told twice), the page it is at stays, and once gone on from it is not put up again (OR-8569: every surface earned,
  // or any frame asked again before the first act, had put the whole opening back up over the first place).
  open(told: Opened): void {
    const f = this.now.focus, key = `${told.title}\n${told.beats.join('\n')}`;
    const up = f.kind === 'opening' && f.told.title === told.title && f.told.beats.join() === told.beats.join();
    const again = this.opened === key;
    this.opened = key;
    if (up || again) { return; }
    this.now = { focus: { kind: 'opening', told, page: 0 } };
  }
  // The opening told apart and gone on from (see open).
  private opened?: string;
  // The grave act chosen once, or nothing armed (see PlaySession.arm).
  arm(command: string | undefined): void {
    const focus = Focusing.unarmed(this.now.focus);
    if (command === this.now.focus.armed) { return; }
    this.now = { ...this.now, focus: command ? { ...focus, armed: command } : focus };
  }
  // What the one who last spoke had yet to say, as the frame told after an act of the world owes it: taken once, by
  // the first frame told after the act (a frame told again for a command of the focus owes nothing new).
  // Whether it was the first frame (and so the one whose telling the command keeps: PlaySession.owe).
  owe(owed: Owed | undefined, turn: number): boolean {
    if (!this.fresh) { return false; }
    this.fresh = false;
    if (owed) {
      const now = { ...owed, turn, ...this.about ? { about: this.about } : {} };
      this.now = { ...this.now, focus: { ...this.now.focus, owed: SpeechOwed.over(now, this.now.focus.owed) } };
    }
    return true;
  }
  // Asked to go on: their next turn, said (in their talk, among its lines), and what is left owed. Nothing owed (a
  // replay, which tells no frame), nothing is said.
  // The owed's own (its by and turn) as it was, for the session to keep its words with the command they are of.
  get owing(): Owed | undefined { return this.now.focus.owed; }
  private on(): string | undefined {
    const { focus, conversation: c } = this.now, owed = focus.owed;
    if (!owed) {
      if (focus.armed !== undefined) { this.now = { ...this.now, focus: Focusing.unarmed(focus) }; }
      return undefined;
    }
    const [said, ...turns] = owed.turns, rest = SessionFocus.bare(Focusing.unarmed(focus));
    if (!said) { this.now = { ...this.now, focus: rest }; return undefined; }
    const theirs = c && focus.kind === 'talk' && focus.with === owed.with;
    // Theirs, and the turn's whose words they are the rest of (OR-2501).
    const turn = c?.lines.findLast(l => l.kind === 'speech' && l.by === owed.by)?.turn;
    const lines: TalkLine[] = [{ kind: 'you', text: owed.said }, { kind: 'speech', text: said, by: owed.by,
      ...turn === undefined ? {} : { turn } }];
    const left = SpeechOwed.rest(owed, turns);
    this.now = { focus: left ? { ...rest, owed: left } : rest,
      ...c ? { conversation: theirs ? { ...c, lines: [...c.lines, ...lines] } : c } : {} };
    return said;
  }
  private static bare(focus: Focus): Focus {
    const out = { ...focus };
    delete out.owed;
    return out;
  }
  // The focus after an act: what was owed is let go, but in the same talk, where it can still be asked for.
  private static still(focus: Focus, owed: Owed | undefined): Focus {
    const out = SessionFocus.bare(focus);
    return owed && out.kind === 'talk' && out.with === owed.with ? { ...out, owed: SpeechOwed.past(owed) } : out;
  }
  // What the last act asked about, as its row said it.
  private about?: string;
  // What the act about to be done is, as the focus reads it after: the act, where the company stands, how long since,
  // and (in a talk) what could be said to them as the question last asked had it.
  ahead(campaign: CampaignView, id: string): Ahead {
    const heard = this.now.focus.kind === 'talk' ? this.seen?.question.talk?.rows.flatMap(r => r.command ?? [])
      : undefined;
    const op = campaign.operator(id) ?? campaign.offered().find(o => o.id === id);
    return { ...op ? { op } : {}, at: Focusing.where(campaign), elapsed: campaign.elapsed,
      ...heard ? { heard } : {} };
  }
  // After an act of the world: the focus its kind sets, and its words, for the lines. fought: whether a fight was
  // fought in it.
  after(campaign: CampaignView, act: { command: string; event: CampaignEvent; ahead: Ahead; fought: boolean }): void {
    const { op, at, elapsed, heard } = act.ahead, moved = at !== Focusing.where(campaign);
    const person = op?.schema === 'talk_to' ? Focusing.whom(op) : undefined;
    const row = this.seen?.question.talk?.rows.find(r => r.command === act.command), said = row?.label;
    const asking = this.asks(campaign, act);
    const next = Focusing.after({ ...this.now, ...op ? { op } : {}, command: act.command, event: act.event, moved,
      fought: act.fought, campaign, before: elapsed, ...person ? this.turned(person) : { turned: [] },
      ...row ? { asked: row.id } : {}, ...heard ? { heard } : {}, ...asking ? { asking } : {} });
    this.about = said && SpeechOwed.about(said);
    const kept = { ...next, focus: SessionFocus.still(next.focus, this.now.focus.owed) };
    const turn = campaign.history.length - 1;
    // The lines the next frame tells are this command's, the turn in the history that caused them (OR-2501).
    this.now = kept.conversation?.untold
      ? { ...kept, conversation: { ...kept.conversation, untold: { ...kept.conversation.untold, ...said ? { said } : {},
        turn } } } : kept;
    this.fresh = true;
  }
  // What is asked in place of the four, where the act answered it at a stake and changed nothing's state: a wrong word
  // pressed on the speaking door, which asks still. (Sent back to the four, the player was told the whole place again
  // on the way to each word after the first.) And where one thing was taken up or put down of several asked about, the
  // others: a pack of four finds had been asked for four times over (OR-13261).
  private asks(campaign: CampaignView, act: { command: string; event: CampaignEvent; ahead: Ahead }):
    string | undefined {
    const { focus } = this.now, rows = this.seen?.question.place?.rows ?? [];
    if (focus.kind !== 'place' || !focus.asking) { return undefined; }
    return SessionFocus.several(campaign, act.ahead.op) || (rows.some(r => r.command === act.command && r.grave)
      && !campaign.changed(act.event).changes.some(c => c.name === 'state')) ? focus.asking : undefined;
  }
  // Whether more is there to be taken up or put down as it was: from the same box, or in it.
  private static several(campaign: CampaignView, op?: Operator): boolean {
    const does = op?.schema, box = op?.bindings?.box;
    return !!does && ['take_item', 'take_out', 'put_in'].includes(does)
      && campaign.offered().some(o => o.schema === does && o.bindings?.box === box);
  }
  // The lines a frame told the step untold with, added to the conversation.
  told(lines: TalkLine[]): void {
    const c = this.now.conversation;
    if (!c) { return; }
    const turn = c.untold?.turn, rest = { ...c, lines: [...c.lines, ...turn === undefined ? lines
      : lines.map(l => ({ ...l, turn }))] };
    delete rest.untold;
    this.now = { ...this.now, conversation: rest };
  }
  // The question asked of a frame told: kept as what was there; a talk whose subject is gone is over, here, once.
  asked(told: Told): void {
    if (told.question.focus.kind !== this.now.focus.kind) { this.now = { focus: told.question.focus }; }
    this.seen = told;
  }
  // What the place led with about someone as the company turned to them: the acts inside their talk, by command, and
  // the one a need of the company's led to them for.
  private turned(person: string): Pick<Conversation, 'turned' | 'led'> {
    const acts = (this.seen?.glance?.acts ?? []).filter(a => a.subject === person), led = acts.find(a => a.want)?.for;
    return { turned: acts.flatMap(a => (a.inside ?? []).map(x => x.command)), ...led ? { led } : {} };
  }
}
