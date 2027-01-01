import type { Frame, Request } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';
import type { Commanded } from '../../src/session/command-coordinator';
import type { Hosted } from './engine-between';
import { EngineChart } from './engine-chart';
import { EngineFloor } from './engine-floor';
import { EngineHex } from './engine-hex';
import { EngineNear } from './engine-near';
import type { EngineTakeUp } from './engine-take-up';
import { FirstPlace } from './first-place';
import { Focusing } from '../../src/session/focus';
import { QuestionAsked } from '../../src/frame/question-asked';
import { SceneBudget } from '../../src/presentation/scene-budget';
import { ChoiceList } from '../../src/presentation/choice-list';
import type { Screen } from '../../src/presentation/screen-types';
import type { Question } from '../../src/frame/talk-question';

// Whatever holds a grave move chosen once: the session, or a rehearsal.
export type Arming = Pick<PlaySession, 'arm'>;
// What the host answers to a command of the session's own, no act of the world (an aim followed, the focus), and the
// question asked of each frame it tells, from the session's focus (OR-1451, engine-focus.md §4). The frame last told is
// kept: a command of the focus alone (turning to someone, a page of the talk, the wares) is answered by it again, its
// question asked anew, nothing of the world built again for it (§5: a focus command rebuilds only the question).
export class EngineAside {
  private shown?: Frame;
  readonly first = new FirstPlace();
  // What the page is sent beside its frames, laid once each has gone: the hex, while the party's aside is open, and the
  // map's chart, where the map is had; and before the chart, the way on that the page leads with, read.
  private readonly hex: EngineHex; private readonly chart: EngineChart; private readonly near: EngineNear;
  private readonly floor: EngineFloor;
  constructor(host: () => Omit<Hosted, 'frame'>, post: ConstructorParameters<typeof EngineHex>[1],
    up: Pick<EngineTakeUp, 'heard' | 'near'>) {
    const heard = up.heard.bind(up);
    this.floor = new EngineFloor(host);
    this.hex = new EngineHex(host, post, heard);
    this.chart = new EngineChart(() => ({ ...host(), ...this.shown ? { frame: this.shown } : {} }), post, heard);
    this.near = new EngineNear(host, { post, heard, near: up.near.bind(up), then: this.charted.bind(this) });
  }
  // What is asked of those, answered whatever else is under way; undefined where it is anything else.
  hears(request: Request): Promise<unknown> | null | undefined {
    if (request.kind === 'hex') { return this.hex.opened(request.open); }
    if (request.kind === 'floor') { return this.floor.now(this.shown); }
    if (request.kind !== 'chart') { return undefined; }
    this.asking = this.shown;
    return this.chart.now();
  }
  // The chart laid once the way on is read, but where the page has asked for it by then.
  private asking?: Frame;
  private charted(): void { if (this.asking !== this.shown) { this.chart.follow(); } }
  stop(): void { this.hex.stop(); this.chart.stop(); this.near.stop(); }
  private tell(frame: Frame): Frame {
    this.shown = frame; this.chart.stop(); this.near.stop();
    if (frame.question?.place) { this.near.follow(); } else { this.chart.follow(); }
    return frame;
  }
  static next(log: { id: number }[]): number { return log.reduce((n, e) => Math.max(n, e.id + 1), 0); }
  static focus(command: string): boolean { return Focusing.is(command); }
  // The frame with the question asked of it (its resting scene's menu among it: MenuTree), the views its step draws
  // laid on its screen (QuestionAsked.drawn: a talk's counters), kept as the last told.
  asked(session: PlaySession, frame: Frame): Frame {
    this.hex.follow();
    return this.tell(QuestionAsked.drawn(session, frame));
  }
  // The focus command done (and the game kept), and the frame last told told again; undefined where none has been.
  // Asked to go on at the place, what is said next is the frame's telling (SpeechOwed); in a talk, it is among the
  // conversation's lines.
  // Gone on from the opening into the place, what came of the answer on the road was told on its last page, and is
  // not told again under the place (OR-2412: the page had cleared it itself): undefined, for the place is come to for
  // the first time, and its frame is told so (FirstPlace).
  // Nor what a talk told in its own lines, under the place once it is left (OR-12916): of its last act, only what came
  // of it is said there ("Hawise Tolley joins you."), and what the world said meanwhile, whose answers are rows there.
  // Nor what a rule had the one they talked with say, but a question still to be answered: "'That was only the door,'
  // says Elara", the wager paid, had stood on both pages running (OR-14123).
  // keep: the command done (Commanded), held by the host as its last, and the game kept.
  async again(session: PlaySession, command: string, keep: (done: Commanded) => void): Promise<Frame | undefined> {
    // Told nothing of but what is said (Given.quiet): nothing perceived before it, no telling worked out for it.
    const answered = FirstPlace.answered(session), opening = session.focus.kind === 'opening';
    const talk = session.focus.kind === 'talk' ? session.conversation : undefined;
    const name = talk && session.campaign.module.entities.find(e => e.id === talk.with)?.name.split(', ')[0];
    const done = await session.command({ key: command, quiet: true });
    const said = done.result.response; keep(done);
    if (this.first.come(session, answered)) { return undefined; }
    const shown = EngineAside.over(this.shown);
    const left = opening && session.focus.kind !== 'opening' && shown
      ? { ...shown, leaf: { ...shown.leaf, exchange: undefined } }
      : talk && shown && session.focus.kind === 'place' ? EngineAside.heard(shown, talk.lines, name) : shown;
    const was = left && said && session.focus.kind === 'place' ? EngineAside.spoken(left, said) : left;
    if (!was) { return undefined; }
    return this.tell({ ...QuestionAsked.drawn(session, was), transcript: session.transcript });
  }
  // A fight that has ended is held on the frame that ended it alone, until the player goes on: told again with the
  // frame for a command of the focus, the fight's page came back after it was left (the owner's play on the
  // Spectrum, 29 November: "looped back into a fight that was over"). So is an episode an act put on (Frame.serial).
  private static over(frame?: Frame): Frame | undefined {
    if (!frame?.combat?.outcome && !frame?.serial) { return frame; }
    const rest = { ...frame };
    delete rest.serial;
    if (frame.combat?.outcome) { delete rest.combat; }
    return rest;
  }
  private static heard(frame: Frame, talk: readonly { text: string }[], name?: string): Frame {
    const { exchange } = frame.leaf, told = new Set(talk.map(l => l.text));
    const lines = exchange?.lines.filter(l => !told.has(l.text) || l.kind === 'event'
      || (l.source?.startsWith('rule:') && (!!l.asks || l.by !== name))) ?? [];
    const left = exchange && lines.length ? { ...exchange, lines } : undefined;
    return { ...frame, leaf: { ...frame.leaf, exchange: left } };
  }
  private static spoken(frame: Frame, text: string): Frame {
    const g = frame.leaf.glanced;
    return { ...frame, leaf: { ...frame.leaf, ...g ? { glanced: SceneBudget.held(g) } : {},
      exchange: { lines: [{ kind: 'speech', text }], notes: [], tone: 'act' } } };
  }
  forget() { this.stop(); this.shown = undefined; this.first.forget(); }
  // What was done, as the engine words it: a way by the label the screen it last sent gave it, anything else by what
  // the action was (see PlayTranscript.entry). But one question standing for many (NewsFold) is told as the row asked
  // it, "You ask Leif for news.", never by the matter it came to next (OR-8010).
  static said(screen: Screen | undefined, command: string, question?: Question):
    { said: string; move: boolean; named: boolean } {
    const fold = [...question?.talk?.rows ?? [], ...question?.place?.rows ?? []]
      .find(r => r.folds && r.command === command);
    if (fold) { return { said: fold.alone ?? fold.label, move: false, named: false }; }
    const way = ChoiceList.command(ChoiceList.ways(screen?.exits ?? []).choices, command);
    return way ? { said: way.label, move: true, named: false } : { said: '', move: false, named: true };
  }
  // The place as it was last told, no fight's end nor episode put on again with it.
  get rest(): Frame | undefined { return EngineAside.over(this.shown); }
  // The frame last told, if any (EngineHost.guarded: an act refused where no frame can be built).
  get last(): Frame | undefined { return this.shown; }
  // A grave move of a fight chosen once (focus:arm, OR-2802), armed within the battle's turn, where the session's
  // command is under way and takes no other: true where it was one. by: what holds it, the session or a rehearsal.
  static arms(by: Arming, command: string): boolean {
    const asked = Focusing.parse(command);
    if (asked?.kind !== 'arm') { return false; }
    by.arm(asked.command);
    return true;
  }
  // An aim followed, told in a line on the frame alone (EngineHost.perform); and, as any act done where the company
  // stands, the place it already said is held, not told again over it.
  static followed(frame: Frame, response?: string): Frame {
    const g = frame.leaf.glanced;
    return response ? { ...frame, leaf: { ...frame.leaf, ...g ? { glanced: SceneBudget.held(g) } : {},
      exchange: { lines: [{ kind: 'telling', text: response }], notes: [], tone: 'act' } } } : frame;
  }
}
