import { DreamOpponents } from '../campaign/dream-opponents';
import { OpenCommand, type Receipt, type Spent } from './open-command';
import type { CreatureGenerationContext } from '../content';
import { Costs, type Stage } from '../costs';
import { Campaign, type CampaignSave } from '../campaign/campaign';
import type { CampaignEvent } from '../record';
import type { Assembly } from '../campaign/load-cache';
import type { BundleSource } from '../campaign/bundle-source';
import type { Battle } from '../battle';
import type { Command } from '../model';
import { PlayerView } from '../presentation/player-view';
import { PlayerFrame } from '../presentation/player-frame';
import type { Memorial } from '../memorial';
import { Crossing } from '../campaign/crossing';
import { AwaitedStagings } from '../campaign/awaited-stagings';
import { PendingPlacements } from '../campaign/pending-placements';
import { Travel, type Journeyed } from './travel';
import { HexBoundary } from '../hex-boundary';
import { Undertakings } from '../presentation/undertakings'; import { HeldLead } from '../presentation/held-lead';
import { HeldActs } from '../presentation/held-acts';
import { Digest } from './digest';
import { SessionAttention } from './session-attention'; import type { Lens } from '../presentation/glance-types';
import { RepeatGuard } from './repeat-guard';
import { KeptRecord } from './kept-record';
import { SaidRecord, type Said } from './said-record';
import { SessionFocus, type Focused, type Told } from './session-focus';
import type { Happening } from '../campaign/campaign-tick';
import { Focusing, type Focus, type Conversation } from './focus';
import type { Told as Opened } from '../presentation/prologue';
import type { Owed } from '../presentation/speech-turns';
import type { TalkLine } from '../frame/talk-lines';
import { Pursuit } from './pursuit'; import { DangerSense } from '../presentation/danger-sense';
import { CommandCoordinator, type Given, type Commanded, type Hands, type TranscriptStep } from './command-coordinator';
import { StaleOffer } from './stale-offer';
import { CommandCarrier, type Carrying, type CombatController, type Known } from './command-carrier';

export type { TranscriptStep } from './command-coordinator';
export interface Transcript {
  version: 1; party?: CreatureGenerationContext[]; scenario: string; seed: string;
  steps: TranscriptStep[]; complete: boolean;
  // A generated world's: what it was drawn for, so that it can be drawn again to replay the steps (see DrawnWorld).
  drawn?: Drawn;
}
// standing: which of the scenarios every first country holds this one holds, by id (all, unless said): for a spec of
// something else, so that what stands in every country does not move under it (the register's AB-13, R88).
export interface Drawn { party: CreatureGenerationContext[]; terrain?: string; origin?: string; memorial?: Memorial;
  // The debt's chain fixed (salvage, carry, recover: DebtShapes); the country as a narrator said it (CountryDesigns).
  standing?: string[]; chain?: string; country?: Partial<Record<'terrain' | 'people' | 'faith', string>> & { adventures?: string[] };
  // A stock opening chosen at creation, begun in ahead of the origin (see StockOpenings): none where none was chosen.
  opening?: string;
  // Its far placements held back until first neared (see PendingPlacements): a replay draws it so again; 'frame', and
  // those nearer held through the first frame (PendingPlacements.soon).
  lazy?: boolean | 'frame' }
export type { CombatController } from './command-carrier';
// Version 2 carries the focus and the conversation under way (OR-1451), so that a game taken up again mid-talk opens on
// the same talk, its questions put and its new replies as they were; version 1 resumes at the place. said: what the
// player was told of each command, by its turn (SaidRecord, OR-2501).
export interface SessionCheckpoint {
  version: 1 | 2; transcript: Transcript; save: CampaignSave; focus?: Focus; conversation?: Conversation;
  said?: [number, Said][]; lens?: Lens }

// The game between commands, as a host marks it before an act it will tell (see PlaySession.mark).
export interface SessionMark {
  campaign: ReturnType<Campaign['mark']>; steps: number; receipts: number; focus: ReturnType<SessionFocus['mark']>;
  last?: OpenCommand; journeyed?: Journeyed; repeats: ReturnType<RepeatGuard['mark']>;
}
// What comes of a command beyond the world's act (the country beyond drawn, what the world held back taken up); and,
// where the world holds back placements (Frontier), those within reach to take up between frames, and taking them up
// (see takeUp).
export interface Expander {
  expand(campaign: Campaign): Promise<unknown>;
  due?(campaign: Campaign, toward?: readonly string[]): string[];
  takeUp?(campaign: Campaign, ids: readonly string[], stop?: () => boolean): Promise<Happening[]>;
}
export type { Receipt, Spent, Timings } from './open-command';

// Host-neutral play loop shared by the browser, CLI replay and tests. Kyr remains the sole rules authority:
// commands are resolved through PlayerView, executed by Campaign, and combat steps through Battle.
export class PlaySession {
  private steps: TranscriptStep[];
  // A command open: resolved and not yet ended (OpenCommand's own phase, the one account of it).
  private get busy(): boolean { return !!this.last && !this.last.ended; }
  // One for each command performed in this session (not kept in a save: a resumed game's revision is its steps).
  readonly receipts: Receipt[] = [];
  // The last command, by its phases (MT-24: OpenCommand), for whoever asks how far it went.
  last?: OpenCommand;
  // The same act again by a hand, back to back, refused (OR-2226: RepeatGuard).
  readonly repeats = new RepeatGuard();
  // What the player attends to among what is offered, for every client to draw (OR-7613).
  readonly attention = new SessionAttention();
  // The lens the player holds over the scene (OR-8539; the owner, 13 December: lenses "are part of the HUD, not the
  // scene"): kept across acts, places and a game taken up again, till they put it away or turn the place's page.
  lens?: Lens;
  // What the game was last kept at: its receipts and the journey it holds (see keeping).
  private keptAt?: string;
  // Whether there is anything to keep since the game was last kept: a command committed (a receipt), or the journey
  // the host holds, which its save holds, changed (MT-24's second step: the host keeps at a receipt, not after every
  // message it answers). at: what kept marks it kept at.
  keeping(bound: unknown): string | undefined {
    const at = `${this.receipts.length} ${JSON.stringify(bound ?? null)}${this.lens ? ` ${this.lens}` : ''}`;
    return at === this.keptAt ? undefined : at;
  }
  kept(at: string): void { this.keptAt = at; }
  // Work done for the last command after its receipt was written (its frame projected, the game kept, what is reckoned
  // ahead while the player reads), charged to that receipt (Receipt.timings); before any, to none. Nested, each part is
  // charged its own time alone: the narrator's leaf within a frame projected is narrated, not projected too.
  // A part's stage of the world's costs charged apart from it: the glance within the narrator's leaf (Costs' glance,
  // Glance.of), so that the telling and the glance are each measured (OR-8474).
  private static readonly apart: Partial<Record<Spent, { stage: Stage; as: Spent }>> = {
    narrate: { stage: 'glance', as: 'glance' } };
  spend<T>(spent: Spent, f: () => T): T {
    const began = performance.now(), inner = this.within, apart = PlaySession.apart[spent], was = apart && Costs.mark();
    try { return f(); } finally {
      const ms = performance.now() - began, moved = apart ? Costs.since(was)[apart.stage]?.ms ?? 0 : 0;
      this.spent(spent, ms - (this.within - inner) - moved); this.within = inner + ms;
      if (apart && moved) { this.spent(apart.as, moved); }
    }
  }
  private within = 0;
  // Work begun now and ended later, between frames (the country beyond prepared): charged, as it ends, to the receipt
  // that was last as it began, its time from beginning to end (the host's other work meanwhile within it).
  charging(spent: Spent): () => void {
    return OpenCommand.since.bind(undefined, this.receipts.at(-1)?.timings, spent, performance.now());
  }
  spent(spent: Spent, ms: number): void {
    const last = this.receipts.at(-1);
    if (last) { OpenCommand.charge(last.timings, spent, ms); }
  }
  // The journey just made (travel:), leg by leg, for a client that tells its legs as the page does; none once an act of
  // the world has followed it.
  journeyed?: Journeyed;
  readonly scenario: string;
  readonly seed: string;
  private complete: boolean;
  private party?: CreatureGenerationContext[];
  private drawn?: Drawn;
  // What the world draws as the company goes (the country beyond a march-stone, see Frontier): drawn as part of the
  // command, so that the same commands replayed draw the same world.
  private expander?: Expander;
  // What the company attends to, and the conversation under way (SessionFocus): the session's, not the world's.
  private attending: SessionFocus;
  // What the player was told of each command (SaidRecord).
  private record: SaidRecord;
  private constructor(readonly campaign: Campaign, history: Omit<Transcript, 'version'>, focused?: Focused,
    said?: [number, Said][]) {
    this.attending = new SessionFocus(focused); this.record = new SaidRecord(said);
    // The player's revision reads the question and the session's view from here (the sixth review's second step).
    PlayerView.attend(campaign, this.attending);
    this.party = structuredClone(history.party); this.drawn = structuredClone(history.drawn);
    this.scenario = history.scenario; this.seed = history.seed;
    this.steps = structuredClone(history.steps); this.complete = history.complete;
  }
  static start(...a: Parameters<typeof PlaySession.starting>): Promise<PlaySession> {
    return Costs.timed('session', () => PlaySession.starting(...a), { id: a[0] });
  }
  private static async starting(scenario: string, seed: string, source: BundleSource,
    party?: CreatureGenerationContext[] | Assembly): Promise<PlaySession> {
    const at: Assembly = Array.isArray(party) ? { party } : party ?? {};
    return DangerSense.begun(new PlaySession(await Campaign.load(scenario, seed, source, at),
      { scenario, seed, steps: [], complete: true, ...(at.party ? { party: at.party } : {}) })
      .extend(new AwaitedStagings(source)));
  }
  // handed: the checkpoint is the session's own from now on (owned), and was kept by this engine (trusted).
  // settled: kept whole by this engine, its facts as it kept them (see Restored).
  static resume(checkpoint: SessionCheckpoint, handed: { owned?: boolean; trusted?: boolean; settled?: boolean } = {})
    : PlaySession {
    KeptRecord.checkpoint(checkpoint);
    const { focus, conversation } = checkpoint, focused = checkpoint.version === 2 && focus
      ? { focus, ...conversation ? { conversation } : {} } : undefined;
    const t = checkpoint.transcript, said = checkpoint.version === 2 ? checkpoint.said : undefined;
    const session = DangerSense.begun(new PlaySession(Campaign.restore(checkpoint.save, handed), t, focused, said));
    if (checkpoint.lens) { session.lens = checkpoint.lens; }
    // Kept by this build, it is what its own record says it was after its last step (see Digest).
    const last = t.steps.at(-1)?.digest;
    if (handed.trusted && last && last !== Digest.of(session.campaign)) {
      throw new Error('This game is not what its own record says it was: it cannot be opened as it was kept.');
    }
    return session;
  }
  // A bare Kyr save has no command history; continuing from it yields an incomplete transcript.
  static fromSave(save: CampaignSave, scenario = 'imported'): PlaySession {
    return new PlaySession(Campaign.restore(save), { scenario, seed: save.state.seed, steps: [], complete: false });
  }
  // A copy of the game to play on beside it (a what-if: the page's lens turned to someone, an act tried), its history
  // its own; as a checkpoint resumed would be, without the round trip (see Campaign.copy).
  copy(): PlaySession {
    if (this.busy) { throw new Error('Copy only between campaign commands'); }
    return new PlaySession(this.campaign.copy(), this.transcript, this.attending.kept, this.record.kept);
  }
  // What the company attends to (Focus), and the conversation under way: the session's own (OR-1451).
  get focus(): Focus { return this.attending.focus; }
  get conversation(): Conversation | undefined { return this.attending.conversation; }
  // The frame a client last told and the question asked of it, and the lines it told the conversation with
  // (QuestionAsked.settle, src/frame: every client reads its question so).
  get told(): Told | undefined { return this.attending.before; }
  tell(lines: TalkLine[]): void { this.attending.told(lines); }
  questioned(told: Told): void { this.attending.asked(told); }
  // What the frame told after an act owes of what was said (SessionFocus.owe).
  // And what it told of the command it was told after, kept with that command in the history (OR-2501), once.
  // What the player was told of the command at a turn of the history (SaidRecord), as told.
  said(turn: number): Said | undefined { return this.record.at(turn); }
  owe(exchange?: { owed?: Owed; lines: readonly { kind: string; text: string; by?: string; update?: true }[] }):
    void {
    if (!this.attending.owe(exchange?.owed, this.campaign.history.length - 1) || !exchange) { return; }
    this.record.keep(this.campaign.history.length - 1, exchange.lines.filter(l => !l.update)
      .map(l => ({ kind: l.kind, text: l.text, ...l.by ? { by: l.by } : {} })));
  }
  // A grave move of a fight chosen once, or let go (OR-2802), within the battle's turn: the focus's alone, no step of
  // the transcript (the command under way holds the session, and the move done lets it go). At rest a grave act is
  // armed by its focus command (focus:arm), a step as every focus command is.
  arm(command: string | undefined): void { this.attending.arm(command); }
  // A new game's opening told apart before the first place (OR-2412): the host's, no step of the transcript.
  open(told: Opened): void { this.attending.open(told); }
  get transcript(): Transcript {
    return { version: 1, ...(this.party ? { party: structuredClone(this.party) } : {}), scenario: this.scenario,
      seed: this.seed, ...(this.drawn ? { drawn: structuredClone(this.drawn) } : {}),
      steps: structuredClone(this.steps),
      complete: this.complete };
  }
  get acting(): boolean { return this.busy; }
  // Where the game stands, by what has been done in it: one more for every command kept, an act or the session's own
  // (the focus, an aim followed), and the same in a game taken up again; never for what the world held back taken up
  // between frames (take-up:), which no one did and which leaves what was offered offered.
  get revision(): number { return this.steps.filter(s => !PlaySession.taking(s.command) && !s.command.startsWith('dream:')).length; }
  // Whether an offer made at a revision is one the game has moved on from (Given.at); none said, it is taken as now's.
  stale(at: number | undefined): boolean { return at !== undefined && at !== this.revision; }
  extend(expander: Expander): this { this.expander = expander; return this; }
  drawnFor(drawn: Drawn): this { this.drawn = structuredClone(drawn); return this; }
  // live: to be written out at once, so not copied (see Campaign.save).
  // The game between commands: one taken while a command is under way (the country beyond it still being drawn) held
  // its effects but not its step (the independent review's A2).
  checkpoint(live = false): SessionCheckpoint {
    if (this.busy) { throw new Error('Save only between campaign commands'); }
    const { focus, conversation } = this.attending.kept, said = this.record.kept;
    return { version: 2, transcript: this.transcript, save: this.spend('checkpoint', () => this.campaign.save(true, live)),
      focus, ...conversation ? { conversation } : {}, ...said.length ? { said } : {},
      ...this.lens ? { lens: this.lens } : {} };
  }
  // The game as it stands between commands, to be taken back to whole (retract): marked by a host before an act whose
  // frame it builds after the session has ended the command (ActWhole, the page's engine), so that an act whose
  // telling fails is no act at all (BRIEF §5C: the view is among what a command commits whole or leaves alone).
  mark(): SessionMark {
    if (this.busy) { throw new Error('Mark only between campaign commands'); }
    return { campaign: this.campaign.mark(), steps: this.steps.length, receipts: this.receipts.length,
      focus: this.attending.mark(), ...this.last ? { last: this.last } : {},
      ...this.journeyed ? { journeyed: this.journeyed } : {}, repeats: this.repeats.mark() };
  }
  // Taken back to the mark: what the session committed since (a command, a journey's legs) undone whole, its steps
  // and receipts with it, and the command's receipt saying so.
  retract(mark: SessionMark, command: string): void {
    this.campaign.undo(mark.campaign);
    this.steps.length = mark.steps; this.receipts.length = mark.receipts;
    this.attending.back(mark.focus); this.last = mark.last; this.journeyed = mark.journeyed;
    this.record.trim(this.campaign.history.length);
    this.repeats.back(mark.repeats);
    this.receipts.push({ id: command, revision: mark.steps, outcome: 'undone', timings: { ...OpenCommand.none } });
  }
  // Where an offered command goes, if it goes anywhere; and, for a driver of the page's engine, where it goes if that
  // is into another hex, which the page sets out on as a journey (a travel request), never as the command itself.
  whither(command: string, act?: string): string | undefined {
    return CommandCarrier.whither(this.campaign, command, act);
  }
  crosses(command: string): string | undefined {
    const to = this.whither(command), from = this.campaign.world.one('at', this.campaign.playerActor ?? 'party');
    return to && from && HexBoundary.crosses(this.campaign.module, from, to) ? to : undefined;
  }
  // What of the session a command is carried with (CommandCarrier's Carrying).
  private get carrying(): Carrying {
    return { campaign: this.campaign, soon: this.soon.bind(this), performed: this.perform.bind(this),
      journeyed: this.went.bind(this) };
  }
  private went(done?: Journeyed): void { if (done) { this.journeyed = done; } else { delete this.journeyed; } }
  // A command as a client gives it (Given: its key, the act, how it is carried), done and returned whole: its result,
  // receipt and step, and the projection and telling after it, each worked out once (OR-8696, OR-9503). The one way a
  // client acts: a row of the scene, a journey's leg, a journey set out on from the map, an aim followed, the focus.
  // What was perceived before it is read before anything of it is done (what the world held taken up included).
  async command(given: Given, controller = PlaySession.auto): Promise<Commanded> {
    if (this.stale(given.at)) { throw new StaleOffer(given.at!, this.revision); }
    const leg = typeof given.movement === 'object';
    const before = given.quiet || this.busy ? undefined : { seen: PlayerView.seen(this.campaign, leg), leg };
    const result = await CommandCarrier.carried(this.carrying, given, controller);
    const at = this.receipts.length, step = this.steps.at(-1);
    const done = CommandCoordinator.done(this.campaign, result, { receipt: this.receipts.at(-1), step,
      ...before ? { before } : {}, ...given.unsealed ? { still: this.still.bind(this, at) } : {} });
    if (!given.unsealed) { this.sealing = done.seal; }
    return done;
  }
  // The frame a client's screen is built on (ScreenModel.of): its last command's own projection, while that is the
  // session's last and the campaign stands as it left it; else (a game begun or opened, what the world held taken up
  // between frames, a surface earned, a fight under way) the campaign's as it stands.
  framed(done?: Commanded): PlayerFrame {
    const last = this.receipts.at(-1), frame = last && !this.busy && done?.receipt === last ? done.projection()
      : undefined;
    return frame?.current ? frame : PlayerFrame.of(this.campaign);
  }
  // The frame after the command a client was last given, worked out before the campaign moves on where no one has
  // asked for it yet, so that asked for later it is still that command's (the architecture review of 21 December).
  private sealing?: () => unknown;
  // Whether the session stands where a command left it (at: its receipts then): none since, and none open.
  private still(at: number): boolean { return this.receipts.length === at && !this.busy; }
  private seal(): void { const s = this.sealing; this.sealing = undefined; s?.(); }
  // id: the act the command is of, where the one who asks has it already (a journey's leg, its way's row: OR-1361); or
  // { act }, the act a client sent with the row's id as the command's key (CommandCoordinator), done as any command.
  // One of the four titled by a word within someone's talk (FourAsks, OR-2324): the talk opened, then the word said in
  // it, each a step of its own, at one press; a replay plays its steps as they were kept, saying nothing after.
  // The session's own, once a command is carried (CommandCarrier): no client's (OR-9503; test/small/one-lifecycle).
  private async perform(command: string, controller = PlaySession.auto, id?: Known): Promise<CampaignEvent> {
    return (await this.enacting(command, controller, id)).result;
  }
  private async enacting(command: string, controller: CombatController, id?: Known): Promise<Commanded> {
    const then = typeof id !== 'string' && !this.replaying ? this.attending.then(command) : undefined;
    const done = await this.performing(command, controller, id);
    if (!then || this.attending.focus.kind !== 'talk' || !this.says(then)) { return done; }
    // Told with what the talk's opening told (CampaignEvent.greeted): a copy, not the campaign's record.
    const { voiced, perceptions, unsaid } = done.result, after = await this.performing(then, controller);
    return { ...after, result: { ...after.result, greeted: { voiced, perceptions, unsaid } } };
  }
  // A word said to them, offered now: a question (Topic), something spoken (Speaker) or asking them to join the company
  // (recruit: the row titled "to join the company" had only opened the talk, OR-8017), never a trade or any other act
  // done within the talk (Levan's talk, led for buying the bell the shrine-keeper was owed, had sold it as it opened).
  private says(command: string): boolean {
    try {
      const id = CommandCoordinator.act(this.campaign, command), op = this.campaign.offered().find(o => o.id === id);
      return !!op && (!!op.topic || !!op.speaker || op.schema === 'recruit');
    } catch { return false; }
  }
  private async performing(command: string, controller: CombatController, id?: Known): Promise<Commanded> {
    this.seal();
    if (this.replaying && command.startsWith('dream:')) { return this.own(this.aside(command)); }
    if (!PlaySession.taking(command)) { await this.soon(); }
    const due = PlaySession.taking(command) ? [] : this.dueNow(command);
    if (due.length) { await this.takingUp(`take-up:${due.join(',')}`); }
    if (this.busy) { throw new Error('A command is already in progress'); }
    if (PlaySession.taking(command)) { return this.own(await this.takingUp(command)); }
    if (command.startsWith('follow:') || Focusing.is(command)) { return this.own(this.aside(command)); }
    const began = performance.now(), resolved = Costs.time('resolve', () => this.resolving(command, id));
    const open = this.last = new OpenCommand(command, performance.now() - began);
    try {
      const done = await CommandCoordinator.transact(this.campaign, open, resolved, this.hands(controller));
      this.steps.push(done.step!); this.receipts.push(done.receipt!);
      // The act answered, which a hand's next command is weighed against (RepeatGuard); a journey's leg is none.
      if (typeof id !== 'string') { this.repeats.answered(command); }
      return done;
    } catch (error) {
      this.receipts.push(open.receipt(this.steps.length, 'undone'));
      throw error;
    } finally { this.campaign.closeCommand(); this.resumed(); }
  }
  // A session's own command whole, with the receipt and the step it kept.
  private own(event: CampaignEvent): Commanded {
    return CommandCoordinator.done(this.campaign, event, { receipt: this.receipts.at(-1), step: this.steps.at(-1) });
  }
  // What of the session the command's transaction works with (CommandCoordinator's Hands).
  private hands(controller: CombatController): Hands {
    return { attending: this.attending, fight: this.asked.bind(this, controller), steps: this.steps.length,
      kept: PlaySession.scripts.has(controller), ...this.expander ? { expander: this.expander } : {} };
  }
  private replaying = false;
  // The command's action, and the aims held before it; the step of the aim to follow, done, takes the aim up first
  // (one row, one act: HeldLead, OR-466).
  // asked: the question put to someone (a topic), by its schema, whose job arisen is taken up (Undertakings.after,
  // OR-7985).
  private resolving(command: string, known?: Known): { id: string; aims: string[]; asked?: string } {
    const id = typeof known === 'string' ? known : CommandCoordinator.act(this.campaign, command, known?.act), action = this.campaign.operator(id);
    const takes = HeldLead.taken(this.campaign, command, action);
    if (takes) { this.follow(takes); }
    return { id, aims: Undertakings.held(this.campaign).map(o => o.id),
      ...action?.topic ? { asked: action.schema ?? action.id } : {} };
  }
  // What the world held back that the company has come within reach of, taken up between frames, while the player
  // reads (OR-6680): a step of the session's own (take-up:<ids>), kept in the transcript with its digest as follow:'s
  // is, so that a replay takes them up where it stands; the command that then comes near them finds them in the world
  // and pays nothing for them (a1's way to the tower had taken three up, 300-400 ms of the act). Nothing, where
  // nothing is due or a command is open. What they say in the watch they are taken up in is told with the next
  // command, as what was taken up after a command is told with it (PendingPlacements: heard, as it nears).
  // toward: where one act could bring the company (see PendingPlacements.due), besides where its offered acts go: the
  // host's walks and journeys, the way bound for.
  // stop: asked as it goes; where it says so, it is given up and the world put back as it was (see EngineTakeUp).
  async takeUp(toward: readonly string[] = [], stop?: () => boolean): Promise<boolean> {
    // What the world held through the first frame goes first, alone (see soon); then what is due.
    if (this.held() && !this.busy) { await this.soon(); PlayerView.observe(this.campaign); return true; }
    if (this.busy || !this.expander?.takeUp || !this.expander.due) { return false; }
    const goes = this.campaign.offered().flatMap(a => Crossing.whither(a) ?? []);
    const due = this.expander.due(this.campaign, [...goes, ...toward]);
    if (!due.length) { return false; }
    this.stopping = stop;
    try { await this.perform(`take-up:${due.join(',')}`); } finally { this.stopping = undefined; }
    // What the company perceives now, worked out while the player still reads: the next command asks it first (as
    // the frame had it before the step), and would work it out then (a1's first way after one: 80 ms).
    PlayerView.observe(this.campaign);
    return true;
  }
  static taking(command: string): boolean { return CommandCarrier.taking(command); }
  // Whether the world holds anything through the first frame (PendingPlacements.soon) that this session can take up;
  // holding: and could take it up now, no command open.
  private held(): boolean { return !!this.taker && PendingPlacements.soon(this.campaign).length > 0; }
  holding(): boolean { return !this.busy && this.held(); }
  // What the world held only through the first frame, taken up by the session's own step before any other, in every
  // client alike: between frames where the page's host takes it up (EngineTakeUp, takeUp), else before the first step
  // asked of it (the terminal, the runner, a hand pressing at once), the same step, so that every client's transcript
  // and world are the same and a replay takes it where it was taken.
  // Once, whoever asks first (a command pressed while the page takes it up waits for it); never within a command. With
  // it what is held to its day and due already, one batch, projected once; and that whoever asks, a journey set out on
  // first among them, or the world would turn on whether the page had come to it before the hand did.
  async soon(): Promise<void> {
    this.seal();
    if (this.soonTaken) { return this.soonTaken; }
    if (this.busy || !this.held()) { return; }
    const ids = PendingPlacements.soon(this.campaign, PendingPlacements.dueNow(this.campaign));
    const taking = this.soonTaken = this.takingUp(`take-up:${ids.join(',')}`)
      .then(() => undefined).finally(() => { if (this.soonTaken === taking) { this.soonTaken = undefined; } });
    return taking;
  }
  private soonTaken?: Promise<void>;
  // What the world holds to its day (PendingPlacement.due) that is due now, taken up by the session's own step before
  // the next command, in every client alike, as the page's host takes it up between frames (EngineTakeUp): the
  // terminal and the runner had taken it after the command that brought it, whose own record then lacked it (OR-9360).
  // Never as a journey sets out or within its legs (Travel.journeying), which draw nothing of it.
  private dueNow(command: string): string[] {
    const journeying = command.startsWith('travel:') || Travel.journeying(this.campaign);
    return this.busy || !this.taker || journeying ? [] : PendingPlacements.dueNow(this.campaign);
  }
  // How what is held back is taken up: the session's frontier's, or where it has none (a game resumed from a
  // checkpoint), from where its world was drawn in this process (PendingPlacements.assembled).
  private get taker(): Expander['takeUp'] {
    const e = this.expander;
    return e?.takeUp?.bind(e) ?? (PendingPlacements.assembled ? this.assembled.bind(this) : undefined);
  }
  private assembled(c: Campaign, ids: readonly string[], stop?: () => boolean) {
    return PendingPlacements.takeUp(c, ids, PendingPlacements.assembled!, stop);
  }
  private stopping?: () => boolean;
  private async takingUp(command: string): Promise<CampaignEvent> {
    const taker = this.taker;
    if (!taker) { throw new Error(`Nothing held back can be taken up here (${command})`); }
    const mark = this.campaign.mark(), open = this.last = new OpenCommand(command);
    try {
      await open.timed('expand', () => taker(this.campaign,
        command.slice('take-up:'.length).split(',').filter(Boolean), this.stopping));
      this.steps.push({ command, digest: open.time('checkpoint', () => Digest.of(this.campaign)) });
      this.receipts.push(open.receipt(this.steps.length, 'success'));
    } catch (error) {
      this.campaign.undo(mark); this.receipts.push(open.receipt(this.steps.length, 'undone')); throw error;
    }
    return { action: 'take-up', elapsed: this.campaign.history.at(-1)?.elapsed ?? 0, changes: [], result: 'success',
      combat: [], response: '' };
  }
  // An aim set aside, gone back to where it has a step, read from the frame now the command has ended.
  private resumed() { this.spend('settle', () => Costs.time('aims', () => Pursuit.resume(this.campaign))); }
  // A fight's turn put to the player's controller: while it waits, the fight's page may be drawn (Campaign.fighting).
  private async asked(controller: CombatController, battle: Battle): Promise<Command> {
    this.campaign.fighting = true;
    try { return await controller(battle); } finally { this.campaign.fighting = false; }
  }
  // An aim chosen to follow (the glance offers it as an act: HeldLead.pull): no time passes and no world fact
  // changes, so it is told as a command and kept in the steps, for the browser, the terminal and a replay alike.
  private follow(aim: string): CampaignEvent {
    // `follow:` alone lets the aim go (none is followed again); else the aim must be one held now (a stale one is
    // refused).
    const held = aim ? Undertakings.held(this.campaign).find(o => o.id === aim) : undefined;
    if (aim && !held) { throw new Error(`No aim ${aim} is held`); }
    Pursuit.follow(this.campaign, aim || undefined);
    this.steps.push({ command: `follow:${aim}`, digest: Digest.of(this.campaign) });
    // Told as the act it is, a decision, by the aim it takes up (HeldActs.made), never as a deed ("You set your mind to
    // it" beside "Ask Owain how many head came down": OR-8003). Nor is a screen built for it (OR-91).
    return { action: 'follow', elapsed: 0, changes: [], result: 'success', combat: [],
      response: held ? HeldActs.made(PlayerView.aim(this.campaign, held)) : 'You set your mind to nothing in particular.' };
  }
  // A command of the session's own, no act of the world: an aim followed (follow:), or the focus (focus:…), whose
  // steps are kept as follow:'s are, so that a replay reaches the same focus; told as no event of the world.
  finishDream(foe: string, battle: Battle): boolean {
    if (!battle.view.outcome || this.busy || this.campaign.dreamLessons.includes(foe)) { return false; }
    this.seal(); this.aside('dream:' + foe); return true;
  }
  private aside(command: string): CampaignEvent {
    const done = command.startsWith('dream:') ? DreamOpponents.learn(this.campaign, command.slice(6))
      : Focusing.is(command) ? this.focusing(command) : this.follow(command.slice('follow:'.length));
    if (command.startsWith('dream:')) { this.steps.push({ command, digest: Digest.of(this.campaign) }); }
    this.last = new OpenCommand(command);
    this.receipts.push(this.last.receipt(this.steps.length, done.result));
    // Back to back is with nothing between: a talk opened and left, a lens turned, is a command between, and the act
    // before it is no longer the one a press repeats (careful-reader-v3-5, P106: a rest, a word with Wenna, and the
    // rest pressed again had only armed its hold, the page left as it was). No act itself, it is never refused: a
    // speaker asked to go on twice is two turns read (RepeatGuard.between).
    this.repeats.between();
    return done;
  }
  // Asked to go on, what is said is its response (SpeechOwed).
  private focusing(command: string): CampaignEvent {
    // The place's own page turned to (the person lens's): one lens at a time (OR-9216).
    if (this.focus.kind === 'place' && Focusing.parse(command)?.kind === 'page') { this.lens = undefined; }
    const owed = this.attending.owing, said = this.attending.command(command, this.campaign);
    // A turn asked for is the words of the command that owed it, kept with it (OR-2501).
    const turn = owed?.turn;
    if (said && turn !== undefined) { this.record.keep(turn, [{ kind: 'speech', text: said, by: owed!.by }], true); }
    this.steps.push({ command, digest: Digest.of(this.campaign) });
    return { action: 'focus', elapsed: this.campaign.history.at(-1)?.elapsed ?? 0, changes: [], result: 'success',
      combat: [], ...said ? { response: said } : {} };
  }
  static readonly auto = CommandCarrier.auto;
  private static readonly scripts = new WeakSet<CombatController>();
  static scripted(record: Command[] | CombatController): CombatController {
    const controller = typeof record === 'function' ? record : PlaySession.next.bind(undefined, structuredClone(record));
    PlaySession.scripts.add(controller); return controller;
  }
  private static next(this: void, queue: Command[], _battle: Battle): Promise<Command> {
    const next = queue.shift(); return next ? Promise.resolve(next) : Promise.reject(new Error('Transcript ended during combat'));
  }
  async replay(steps: TranscriptStep[]): Promise<void> {
    this.replaying = true;
    try { await this.replayed(steps); } finally { this.replaying = false; }
  }
  private async replayed(steps: TranscriptStep[]): Promise<void> {
    for (const [i, step] of steps.entries()) {
      const controller = PlaySession.scripted(step.combat ?? []);
      await KeptRecord.play(this, step, controller);
      const recorded = this.steps[this.steps.length - 1]!;
      KeptRecord.matched(step, recorded, i);
    }
  }
  // Canonical, host-independent result used for CLI/browser parity.
  canonical(): string {
    return JSON.stringify({ transcript: this.transcript, save: this.campaign.save(true),
      view: PlayerView.observe(this.campaign), chronicle: PlayerView.chronicle(this.campaign) });
  }
}
