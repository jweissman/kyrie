import { Portraits } from '../../src/ui/portraits'; import { ActWhole } from './act-whole';
import { CompanyPortraits } from '../../src/paintings/company-portraits';
import { PlaySession } from '../../src/session/play-session';
import { SessionAttention } from '../../src/session/session-attention';
import { PlayerView } from '../../src/presentation/player-view'; import { PlayerFrame } from '../../src/presentation/player-frame';
import type { Commanded, Given } from '../../src/session/command-coordinator';
import { ActionFeedbackView } from '../../src/presentation/action-feedback';
import { FictionalTime } from '../../src/time/fictional-time';
import { Undertakings } from '../../src/presentation/undertakings';
import { ScreenModel } from '../../src/ui/screen-model'; import { CombatModel } from '../../src/ui/combat-model';
import { FightFlow } from './fight-flow'; import { Tactics } from '../../src/tactics'; import { Pressing } from '../../src/pressing'; import { FightStopped } from '../../src/ui/fight-stopped';
import type { Battle } from '../../src/battle'; import { Travel } from '../../src/session/travel';
import type { Command } from '../../src/model';
import type { Screen } from '../../src/presentation/screen-types';
import { Creation } from './creation'; import { EngineRehearsal } from './engine-rehearsal'; import { EngineRepeat } from './engine-repeat';
import { EngineCreation, type CreationState } from './engine-creation';
import type { CreationChoice } from '../../src/creation/creation-flow'; import { Foregone } from '../../src/ui/foregone';
import { EngineStarts, type Starting } from './engine-starts';
import { EngineTakeUp } from './engine-take-up'; import { ScreenViews } from '../../src/presentation/screen-views';
import { FirstChoice } from '../../src/creation/first-choice';
import { LifeOffers } from '../../src/world/life-offers';
import { Frontier } from '../../src/world/frontier'; import { EngineForesight } from './engine-foresight';
import type { Campaign } from '../../src/campaign/campaign';
import type { CampaignEvent } from '../../src/record/command-event';
import { Scenarios } from '../scenarios'; import { EngineUnderway } from './engine-underway';
import type { Entry, Frame, Leaf, Message, Request } from '../../src/creation/protocol';
import { SaveCodec } from './save-codec'; import { KeepFailure } from './keep-failure';
import { KeptGame } from './kept-game'; import { WorldKeying } from './world-keying';
import { Narrator, type Told } from '../../src/presentation/narrator';
import { Prologue } from '../../src/presentation/prologue';
import { FightBegun } from '../../src/presentation/fight-begun'; import { FightFates } from '../../src/presentation/fight-fates';
import { Obituary } from '../../src/narrative/obituary';
import { BandNames } from '../../src/narrative/band-names';
import { Itineraries } from '../../src/presentation/itinerary';
import { BuildStamp } from '../../src/session/build-stamp';
import { Oracle, type OracleAct } from '../../src/presentation/oracle';
import { EngineAside } from './engine-aside';
import { AwaitedStagings } from '../../src/campaign/awaited-stagings'; import { Likenesses } from '../../src/presentation/likenesses';
import { Glance } from '../../src/presentation/glance'; import { DangerAhead } from './danger-ahead'; import { DangerSense } from '../../src/presentation/danger-sense';
import { FlightMarks } from './flight-marks'; import { BoundJourney } from './bound-journey'; import { LegTold, type LegPassed } from './leg-told'; import { Earned } from 'kyr-lang'; import { Atmospheres } from '../../src/presentation/atmosphere'; import { Scenery } from '../../src/ui/scenery'; import { Serials } from './serials';

// A journey as it goes: each leg as it was told, and the frame the last one left, if it left one. passed: where the
// last leg was told by its receipt, the host as it was before it (see passed), for the frame built where it ends.
interface Trail { legs: NonNullable<Frame['travel']>['legs']; last?: Frame; passed?: { country?: string; recap: boolean } }
// What the page said was done (EngineAside.said); for a journey's leg, the act of the way taken and where the leg goes.
interface Context { said: string; move: boolean; named: boolean; way?: string; to?: string }

// The engine's side of play. It holds the one PlaySession, carries out what the player chose, and answers with a
// frame: everything the page draws. A fight pauses on each of the company's turns until the page sends a choice.
export class EngineHost {
  private readonly rehearsal = new EngineRehearsal(() => this.saving(),
    () => this.post({ kind: 'frame', frame: this.settled() }));
  // Whether a game is kept after each frame. A spec worker keeps none unless it proves keeping: each keying held its
  // world for seconds, and a spec of many lives piled them to some 3 GB (OR-7963; test/support/lean-caches).
  static keeps = true; private session?: PlaySession;
  // A generated world goes on past its edges: the country beyond is drawn when the company first comes to one.
  private frontier?: Frontier; private log: Entry[] = [];
  // doing: the act under way, by its label (see begun).
  private opening: string[] = []; private doing?: string;
  // How long the story was when the command under way began: what was told before it did not start its fight.
  private began = 0; private screen?: Screen; private commanded?: Commanded;
  // The last command, as the narrator tells it until the next; and the country the company was last in, so that
  // coming into another is marked. last: the last act and its timings, for the oracle (OR-1151).
  protected told?: Told; private last?: OracleAct; private country?: string; private crossed = false;
  // Whether the page tells the game's opening apart, before the first place (see Prologue); whether the next page is
  // the first of a game taken up again: it opens on what the company was about; and how long the last command took the
  // engine, before the screen was built and told.
  private apart = false; private resumed = false; private spent = 0; private waited = 0; private choosing = 0;
  private turn?: { battle: Battle; resolve: (c: Command) => void };
  // The last fight the company chose in, held on its page once it has ended, until the player goes on.
  protected fought?: Battle; protected game = 0; private busy?: number;
  private readonly creation = new Creation(); private readonly made = new EngineCreation();
  // A hand's press of the act just answered, again at once, not taken; the act just done held to repeat (OR-2226).
  private readonly repeats = new EngineRepeat(() => this.session, () => this.settled());
  private readonly starts = new EngineStarts(this.creation, m => this.post(m));
  private readonly foresight = new EngineForesight(this.creation, this.made, this.starts);
  // Idle at last: nothing more begun, and what was under way finished (a country drawn ahead, and the start it asks:
  // see EngineForesight.settled, EngineStarts.settled).
  async idle(): Promise<void> { for (const s of [this.up, this.foresight, this.starts]) { await s.settled(); } }
  // Let go, as a spec ends (test/support/hosts-let-go, OR-8790): the work a host arms while the player reads (a start
  // made ready a moment after a choice, a take-up 400 ms after a frame, the danger reckoned ahead) given up, nothing
  // more armed until it is asked again, and what is under way finished, so that none of it comes due in the next spec
  // of a shared process and is counted there (OR-8771). live: the hosts asked anything since they were last let go,
  // where a harness keeps them.
  static live?: Set<EngineHost>;
  async letGo(): Promise<void> { this.aside.stop(); await this.up.letGo(this.danger); await this.idle(); }
  // The command under way, if any, which a checkpoint waits for.
  private working: Promise<unknown> = Promise.resolve(); private readonly underway = new EngineUnderway();
  // Which game the host plays: one begun or opened is the next. A command that ends after another game has begun
  // writes nothing into it, and a fight it is in is fought on by the game's tactics (the architecture review's A2: a
  // new game took the old command's journal entry). The game a command is under way in, while it is.
  constructor(private readonly post: (message: Message) => void) {}
  // The game begun, for a client in the same process (the terminal) that plays it on the same session.
  get played(): PlaySession | undefined { return this.session; } warm() { this.starts.warmRules(); }
  async handle(request: Request): Promise<unknown> {
    if (EngineTakeUp.waits.has(request.kind)) { await this.up.settled(); }
    if (request.kind === 'rehearsal') { return this.busy !== undefined || this.turn ? null : this.rehearsal.take(this.session, request); }
    EngineHost.live?.add(this); this.up.still = false;
    // What a developer needs to reproduce what the player sees (the oracle, OR-1151): asked, it changes nothing, not
    // even the danger reckoned ahead is let go for it.
    if (request.kind === 'about') { return Oracle.of(BuildStamp.about, this.session, this.screen, this.last); }
    // What is attended, told by a hand moving over the rows (OR-8430): it changes nothing of the world nor of what is
    // reckoned ahead, and is answered at once.
    const attended = SessionAttention.hosted(this.session?.attention, request); if (attended) { return attended; }
    // The lens turned on or put away (OR-8539): the session's, kept with the game, nothing of the world changed.
    if (request.kind === 'lens') { if (this.session) { this.session.lens = request.lens; this.saving(); } return null; }
    const beside = this.aside.hears(request); if (beside !== undefined) { return beside; }
    this.danger.stop();
    switch (request.kind) {
      case 'catalog': return Creation.catalog(); case 'setting': return this.creation.setting(request.campaign);
      case 'world': case 'ahead': case 'seed': return this.foresight.asked(request);
      // New Game makes a life in this world alone: a world of its own is chosen at the door before any world (the
      // owner, 17 December, OR-8691: "'Another World' should not be an option in Creation").
      case 'beginning': return FirstChoice.step({ ...request.kept ? { kept: request.kept } : {},
        offers: LifeOffers.reference() });
      case 'idle': await this.idle(); return null; case 'serial': return Serials.of(request.id) ?? null;
      case 'creation': return request.step ? this.chosen(request.step, request.value ?? '') : this.made.state();
      // Set out now (rolled): the life drawn whole from the flow's defaults, as the start made ahead was (OR-120).
      case 'set-out': return this.begin({ ...this.made.setting(request.origin, request.rolled),
        ...request.apart ? { apart: true } : {}, ...request.opening ? { opening: request.opening } : {} });
      case 'preview': return Creation.preview(request.party, request.generated);
      case 'begin': return this.begin(request); case 'ready': this.starts.prepare(request); return null;
      case 'resume': return this.resume(request.saved, { world: request.world, apart: request.apart });
      // A grave move of a fight chosen once (OR-2802), within the battle's turn: armed, and the frame told again.
      case 'perform': return this.turn && EngineAside.arms(this.session!, request.command) ? this.frame()
        : this.command(() => this.repeats.stale(request) ?? this.repeats.pressed(request)
          ?? this.whole(request.command), request.command);
      case 'fight': if (!this.flow.held(request.choice, () => { this.pressing = false; this.post({ kind: 'frame', frame: this.frame() }); })) {
        this.pressing = !!request.through; this.fight(request.choice);
      } return null;
      case 'travel': return this.command(() => this.repeats.stale(request) ?? this.travel(request.destination));
      case 'plan': this.sought = request.destination; this.ahead();
        return Itineraries.plan(this.session!.campaign, request.destination)?.legs.map(l => l.to) ?? null;
      // A journey given up: it is no longer held, nor shown.
      case 'unbind': this.bound = undefined; return this.frame();
      case 'kept': this.worlds.acknowledged(request.key, request.ok); return null;
      // The page's download waits for the command under way (the independent review's A2).
      // With the story so far, so that a game opened from the file has its Story page (the review's A24).
      // A save file says which build made it (COR-06: it had carried no stamp): it is checked as it is opened, as
      // any file brought in is, and one too old to open says whose it was.
      case 'checkpoint': await this.working; await this.up.settled();
        return this.session ? JSON.stringify({ build: BuildStamp.current, checkpoint: this.session.checkpoint(true),
          log: this.log, ...this.bound ? { bound: this.bound } : {} }) : null;
      // Every surface earned (the oracle's; a spec's earned stage, OR-1245), and the frame drawn again with them.
      // Both once what is being taken up between frames is (EngineTakeUp.waits): read meanwhile, a take-up under way
      // was counted with the next command (OR-8825).
      case 'story': return this.log; case 'receipts': return this.session?.receipts ?? []; case 'earn': Earned.grant(this.session?.campaign); return this.session ? this.settled() : null;
    }
  }
  // A choice in the making of a life, and the start it now asks for made ready meanwhile (see EngineStarts.readying)
  // once the life is whole and only setting out is left; till then its country's texts alone are read. Made ready at
  // every choice, a start the next choice gave up had held the presses after it: Roll again took 5 s, and once 11.
  private chosen(step: CreationChoice, value: string): CreationState {
    const state = this.made.choose(step, value), only = state.at === 'go' ? undefined : 'read';
    this.starts.readying(this.made.starting(), only); return state;
  }
  private async begin(r: Starting): Promise<Frame> {
    const game = this.abandon(); this.foresight.begun();
    // Made ready while the player read the page: only what is left of it is waited for, and said as it goes.
    const session = await this.starts.take(r);
    this.starts.said('Telling where you are');
    if (game !== this.game) { throw new Error('Another game was begun meanwhile.'); }
    this.frontier = r.campaign === Creation.generated
      ? new Frontier(r.seed, Scenarios.source(), r.terrain ? { region: { terrain: r.terrain } } : {}) : undefined;
    if (this.frontier) { session.extend(this.widening(game)); }
    return this.took(session, !!r.apart);
  }
  // A session begun elsewhere, told as one begun here, its opening apart: the lookbook's fixed fragment (OR-543), whose
  // frames are the rows its specimens are drawn from, the engine's own as the page has them.
  adopt(session: PlaySession): Frame { this.abandon(); this.frontier = undefined; return this.took(session, true); }
  // A game begun: its session played, nothing of the last one's telling kept, and its first page told.
  private took(session: PlaySession, apart: boolean): Frame {
    this.session = session; this.log = []; this.opening = []; this.screen = undefined; this.told = undefined;
    this.country = this.commanded = undefined; this.crossed = false; this.worlds.held = undefined; this.apart = apart;
    return this.settled();
  }
  // A game kept in this browser (packed), or a save file: a checkpoint, with or without the page's telling of it.
  // A game kept in this browser is its state and the world it names, kept apart (see KeptGame).
  private async resume(text: string, { world, apart }: { world?: string; apart?: boolean } = {}): Promise<Frame> {
    const game = this.abandon(); this.foresight.drop();
    const { parsed, part } = await KeptGame.opened(text, world);
    if (game !== this.game) { throw new Error('Another game was begun meanwhile.'); }
    const saved = KeptGame.join(parsed, part), kept = KeptGame.state(parsed);
    // Parsed here for this alone, it is handed over; one this very build kept (state and world) is not checked again.
    // One kept by another build is checked as it is opened, and if it cannot be, the player is told why.
    const trusted = kept && parsed.build === BuildStamp.current;
    try { this.session = PlaySession.resume(saved.checkpoint, { owned: true, trusted }); } catch (error) {
      throw trusted ? error : KeptGame.unopened(parsed, error);
    }
    // The world it came with is kept already: known by the same key, and by the module the campaign now holds.
    // One another build kept is keyed and kept again, as this one writes it.
    this.worlds.held = trusted && part
      ? { ...KeptGame.taken(parsed.world, part, this.session.checkpoint(true).save), kept: true } : undefined;
    const t = saved.checkpoint.transcript, terrain = t.drawn?.terrain;
    this.frontier = Frontier.generated(t.scenario)
      ? new Frontier(t.seed, Scenarios.source(), terrain ? { region: { terrain } } : {}) : undefined;
    this.session.extend(this.frontier ? this.widening(game) : new AwaitedStagings(Scenarios.source()));
    this.log = (saved.log ?? []).map((e, i) => ({ ...e, id: e.id ?? i, notes: e.notes ?? [] }));
    this.bound = saved.bound;
    this.opening = []; this.screen = undefined; this.told = this.commanded = undefined; this.country = undefined;
    // Kept before anything was done (the page left in its opening), it opens as it began, on its opening; there is
    // nothing to take up (reloaded in the opening, the place had said why the company came three times over: in the
    // recap, the place and the aim).
    const fresh = this.log.every(e => Prologue.kept(e));
    this.crossed = !fresh; this.resumed = !fresh; this.apart = fresh && !!apart;
    return this.settled();
  }
  private async perform(command: string,
    context: Context = EngineAside.said(this.screen, command, this.session?.told?.question)): Promise<Frame> {
    const session = this.session; if (!session) { throw new Error('No game is under way'); }
    // An aim chosen to follow is the session's command like any other, no event of the world, but told in a line: the
    // first act of play had told nothing, the rows only reshuffling and one turning gold (M22's second review, OR-41).
    // Told on the frame alone, not as an act's telling: what the page leads with is the terminal's and the runner's
    // (test/action-identity), which no telling of what came before decides.
    // Play has begun with it: the opening is not told again over the frame it asks (the owner's play, 4 December: an
    // aim taken up as the first act after an opening with no act of its own, the order's and the debt's, put the whole
    // opening back up, prologue and all; "I genuinely thought the game was broken").
    if (command.startsWith('follow:')) {
      const done = await session.command({ key: command, quiet: true }); this.keeping(done); this.crossed = true;
      // Its question asked again over the line (what the scene tells: SceneTold, OR-2413).
      return this.asked(EngineAside.followed(this.afresh(), done.result.response));
    }
    // A command of the focus (turning to someone, a page of the talk, the wares): the session's, no world act, so the
    // frame last told is told again with its question asked anew (EngineAside).
    // None to tell again, it is told as come to: the first place, gone on to from the opening (FirstPlace).
    if (EngineAside.focus(command)) { return await this.aside.again(session, command, this.keeping) ?? this.afresh(); }
    await this.act(command, context); return this.settled();
  }
  private afresh() { this.told = undefined; return this.settled(); }
  // The command done and kept as told, its frame not yet built: what the company perceives after it.
  // A journey's leg (way: the act of the way taken) is read as its receipt tells it (PlayerView.glimpse: OR-1361), its
  // frame built only where the journey ends; the row it was offered in is the way Travel chose, said in its own words.
  // What came of it is the command's own telling (Commanded.telling, OR-9503): what was perceived before and after,
  // whether the company moved, its feedback and its entry in the story, never read again from the campaign here.
  private async act(command: string, context: Context) {
    const session = this.session!, game = this.game, campaign = session.campaign, started = performance.now();
    // Pressing on is for the fight it was pressed in: carried on, the next two fights at the hobs' hold, their chief's
    // among them, were fought out with no page at all (Mission 20's fourth round, F 144, 147).
    // A foregone fight (easily won) is one act: begun pressing, fought through unless it turns (see Foregone).
    this.aside.first.acted(); this.fought = undefined; this.began = campaign.history.length;
    this.pressing = Foregone.is(this.screen, command);
    const row = context.way ? undefined : PlayerFrame.of(campaign).row(command);
    this.doing = context.way ? context.said : row?.choice.name;
    try {
      // The row's grounded act sent with its id, as the runner's (OR-8696); a journey's leg the act of the way taken,
      // carried toward where the leg goes (Given.movement).
      const given: Given = context.way ? { key: command, act: context.way, movement: { leg: context.to! } }
        : { key: command, ...row ? { act: row.action.id } : {} };
      FlightMarks.mark('enact'); const done = this.commanded = await session.command(given, this.controlling(game));
      const telling = done.telling(); FlightMarks.mark('enacted');
      if (game !== this.game) { throw new Error('That game is no longer under way.'); }
      const { feedback, moved } = telling;
      this.log.push(telling.entry({ ...context, id: EngineAside.next(this.log) }));
      // A choice made from an opened list is echoed as the action it was ("You buy a torch for Bran").
      const said = context.named ? feedback.attempt : context.said;
      // What the fight opened on as it began, not read again after it, which took what a rule said as it ended for it
      // (OR-6402: the robbers' running, untold).
      // A fought act told after its fight: what the fight opened on is not told again (GR-05).
      const told = this.fought ? ActionFeedbackView.fought(feedback, [], [], this.opening) : feedback;
      this.told = { event: done.result, feedback: told, said, moved };
      this.last = { label: said || this.doing || command, command };
      return telling.after;
    } finally {
      if (game === this.game) { this.turn = undefined; this.opening = []; this.spent = performance.now() - started; }
    }
  }
  // One command at a time in a game: another, while one is under way, is not done, and leaves that one as it was (a
  // fight waiting on the player went unanswerable: the review's A2); nor refused, but answered (EngineUnderway).
  // pressed: the act asked for, which what is being taken up may be given up for (EngineTakeUp.yieldTo).
  private command<T>(run: () => Promise<T>, pressed?: string): Promise<T> {
    const busy = this.busy === this.game && this.underway.answer(this.working, this.aside, this.turn && this.frame());
    if (busy) { return busy as Promise<T>; }
    const game = this.busy = this.game, asked = performance.now();
    const done = this.up.yieldTo(pressed).then(() => { this.waited = performance.now() - asked; return run(); })
      .finally(() => { if (this.busy === game) { this.busy = undefined; } });
    this.working = done.catch(() => undefined); return done;
  }
  // The game left for another: a fight of its that waits on the player is fought on by the game's tactics, so that its
  // command can end, and whatever it then does is written nowhere. The game begun or opened now.
  private abandon(): number {
    const turn = this.turn; this.flow.clear(); this.rehearsal.close();
    this.turn = undefined; this.fought = undefined; this.busy = undefined; this.working = Promise.resolve();
    this.bound = undefined; this.last = undefined; this.aside.forget();
    if (turn) { turn.resolve(Tactics.choose(turn.battle.state, turn.battle.plain(turn.battle.legalCommands()))); }
    return ++this.game;
  }
  // The fight's controller for a command of one game: the page's while that game is played, and its tactics after.
  private controlling(game: number) { return this.control.bind(this, game); }
  // The time a turn waits on the player is theirs, kept apart from the act's engine time (OR-8731: an attack's 6.4 s).
  private control(game: number, battle: Battle, since = performance.now()): Promise<Command> {
    return game === this.game ? this.controller(battle).finally(() => { this.choosing += performance.now() - since; })
      : Promise.resolve(Tactics.choose(battle.state, battle.plain(battle.legalCommands())));
  }
  // A journey along known ways: each leg the command the page offers for it, told as it is made; the frame it ends
  // with says each leg (where it came, when, how the way went, what came of it), and why it stopped if it did.
  // Where the company set out for and has not come to: held until it arrives, sets out for somewhere else, or gives
  // it up, and kept with the game, so that every page says where it is going and how far it has still to go (the
  // owner's interim report: a destination set out for was forgotten as soon as the journey stopped). boundFor: the aim
  // followed when it was set out on: a journey set out on for another aim is not gone on with once the aim followed has
  // changed (after the father's cart was found, the page led on to Mistshaw "where you set out for").
  private bound?: string; private boundFor?: string; private travelling = false; private trail?: Trail;
  private async travel(destination: string): Promise<Frame> {
    const session = this.session; if (!session) { throw new Error('No game is under way'); }
    const trail: Trail = this.trail = { legs: [] };
    this.bound = destination;
    this.boundFor = Undertakings.aimedAt(session.campaign, destination);
    // Kept once it ends, not after every leg (each a whole game written out: AX-05, a journey of four legs had kept
    // the game five times).
    this.travelling = true;
    // Its frame built where it ends, before what it was bound for is let go, as the last leg's had been.
    const done = await Travel.go({ campaign: session.campaign, perform: this.leg.bind(this) }, destination)
      .then(d => { this.ended(trail); return d; })
      .finally(() => { this.travelling = false; this.trail = undefined; this.saving(); });
    const plan = Itineraries.plan(session.campaign, destination);
    // Come there, or with no way on known from where it stopped, nothing is held: the page had said "Go on to …
    // (0 minutes)" after a set-out that found no way, and going on only said so again (the navigation review).
    if (done.arrived || !plan) { this.bound = undefined; }
    // Each leg as it was told, and what it brought that its telling does not (water gone round: see Travel.found).
    const legs = trail.legs.map((l, i) => ({ ...l,
      journey: [...l.journey, ...done.legs[i] ? Travel.found(done.legs[i]) : []] }));
    const frame = trail.last ?? this.settled();
    const to = plan?.name ?? Travel.named(session.campaign, destination) ?? 'where you set out for';
    const travel = { to, arrived: done.arrived, legs, ...done.stopped ? { stopped: done.stopped } : {} };
    // The journey is one line of the glance where it ends; its legs stay with the place's full telling.
    const glance = frame.leaf.glance && Glance.came(frame.leaf.glance, { ...travel, ...Travel.why(done) }, frame.leaf);
    // Its question asked again over the glance as it now is, and the journey made (what the scene tells: SceneTold).
    return this.asked(glance ? { ...frame, leaf: { ...frame.leaf, glance }, travel } : { ...frame, travel });
  }
  // One leg of a journey, done as the page does a way chosen, and kept as it was told: by its receipt (LegTold), where
  // it tells all the page tells of it; else by its frame, built whole. wholeLegs: every leg by its frame, as before
  // the receipt (AX-05), the oracle the receipt is held equal to (test/journey-receipt).
  wholeLegs = false;
  // to: where the leg goes, the one hex it may come into (Given.movement).
  private async leg(command: string, said: string, id: string, to: string): Promise<CampaignEvent> {
    const trail = this.trail!;
    const view = await this.act(command, { said, move: true, named: false, ...this.wholeLegs ? {} : { way: id, to } });
    const passed = this.wholeLegs ? undefined : LegTold.of(this.session!.campaign, this.told!, view);
    if (passed) { this.passed(trail, passed); } else { this.framed(trail, this.settled()); }
    return this.session!.campaign.history.at(-1)!;
  }
  private framed(trail: Trail, last: Frame, at = trail.legs.length) {
    trail.last = last; trail.passed = undefined;
    trail.legs[at] = { place: last.screen.place.name, id: last.screen.place.id, at: last.screen.clock,
      journey: last.leaf.journey ?? [], lines: (last.leaf.exchange?.lines ?? []).map(l => l.text) };
  }
  // A leg told by its receipt leaves the host as its frame would have (see leaf): the country it came into, the told
  // marked, a recap let go; and the journey held let go where its aim is no longer followed (see journeying). What it
  // was before is kept, for the frame built where the journey ends.
  private passed(trail: Trail, { country, ...told }: LegPassed) {
    trail.passed = { ...this.country ? { country: this.country } : {}, recap: this.resumed };
    trail.last = undefined; trail.legs.push(told);
    this.screen = undefined; this.country = country; this.crossed = true; this.resumed = false;
    if (this.bound && this.session!.campaign.running && !BoundJourney.held(this.session!.campaign, this.bound,
      this.boundFor)) { this.bound = undefined; }
  }
  // Where the journey ends, after a leg told by its receipt: that leg's frame, built as it would have been then.
  private ended(trail: Trail) {
    const passed = trail.passed; if (!passed) { return; }
    this.country = passed.country; this.resumed = passed.recap;
    this.framed(trail, this.settled(), trail.legs.length - 1);
  }
  // Coming to a march-stone draws the country beyond it, the first time: some seconds, once, said while it lasts. It
  // is drawn as part of the command (see PlaySession.extend), so a replay of the game draws it too.
  // And what the world holds back within reach, taken up between frames (see EngineTakeUp).
  private widening(game: number) { return EngineTakeUp.of(this.frontier!, this.widen.bind(this, game, this.frontier)); }
  private async widen(game: number, frontier: Frontier | undefined, campaign: Campaign) {
    if (game === this.game && frontier?.drawing(campaign)) {
      this.post({ kind: 'progress', stage: 'The country beyond is being drawn' });
    }
    return frontier?.expand(campaign);
  }
  // The fight's controller: the page turns to the fight, opening with what started it, and waits for a choice.
  // Pressed on to its end (the cold review's REV-16: a fight decided, then clicked through blow by blow): each turn of
  // the company's fought by its own tactics, until the fight ends or the engine's one rule stops it (see PressOn),
  // which says why (Pressing.halted).
  private pressing = false; private readonly pressed = new Pressing(); private readonly flow = new FightFlow();
  readonly controller = (battle: Battle) => new Promise<Command>(resolve => {
    // A fight begins where the company now is (it may have just come there), not where the page last showed it.
    if (!this.opening.length) {
      this.opening = FightBegun.opening(this.session?.campaign, this.began, this.doing); this.screen = undefined;
    }
    this.pressing ||= !battle.activeTime && Foregone.met(battle);
    const pressed = this.pressed.next(battle, this.pressing, this.session && BandNames.of(this.session.campaign));
    if (pressed.command && !battle.activeTime) { resolve(pressed.command); return; }
    this.pressing = this.flow.next(battle, pressed.command, c => this.fight(c));
    this.turn = { battle, resolve }; this.fought = battle; this.post({ kind: 'frame', frame: this.frame() });
    this.underway.turned();
    // The fight's standing reckoned after the frame has gone (OR-1351), the frame sent again where it moved.
    DangerSense.later(battle, () => { this.post({ kind: 'frame', frame: this.frame(), refresh: 'standing' }); }, () => this.turn?.battle === battle);
  });
  // The companion's choice, as one of the commands the fight allows them now; none, and they fight on their own.
  // Whatever was armed in the turn is let go by it.
  private fight(choice?: string | Command) {
    const turn = this.turn; if (!turn) { return; }
    const chosen = typeof choice === 'object' ? choice : FightFlow.choice(turn.battle, choice);
    this.turn = undefined; this.session?.arm(undefined); turn.resolve(chosen);
  }
  // An act and its frame, one (ActWhole): where the frame cannot be built, the act is taken back whole. A journey's
  // legs are each a command, kept as they are told (MT-31, whether a journey is one unit, is open).
  private whole(command: string): Promise<Frame> {
    return ActWhole.of(this, this.session, command, () => this.perform(command));
  }
  // A frame once a command is done, with the game to keep in this browser sent after it.
  // Charged to the last command's receipt as projected, its leaf narrated (PlaySession.spend).
  protected settled(): Frame { return this.session!.spend('project', () => this.framing()); }
  private framing(): Frame {
    const started = performance.now();
    this.screen = ScreenModel.of(this.session!.framed(this.commanded));
    const built = performance.now(), frame = this.frame(), told = performance.now();
    this.fought = undefined;
    frame.timing = { engine: Math.round(this.spent - this.choosing), screen: Math.round(built - started),
      narrative: Math.round(told - built), waited: Math.round(this.waited), ...this.starts.phases };
    this.last = Oracle.timed(this.last, frame.timing);
    this.starts.phases = {}; this.spent = 0; this.waited = 0; this.choosing = 0; this.repeats.hint(frame);
    if (!this.travelling) { this.saving(); }
    return frame;
  }
  // The aim the player chose to follow, kept with the game; the page drawn again for it, nothing else done.
  // The game is kept once its frame has gone to the page, so the page never waits on it: at a receipt, a command
  // committed (MT-24), or the journey held changed, and not again for a message that committed nothing (a frame
  // drawn again, a story asked for): it had been kept twice for every act.
  // What the world held through the first frame is taken up first, as soon as the frame has gone, and the game kept
  // with it: taken up only once the world new to keep was keyed (rest), the page's first press had come before it and
  // paid for it within its act (take-up:factors,den and go, OR-8825).
  // And a press made meanwhile goes before the keep, which waits for its command (EngineTakeUp.clear, OR-7110).
  private saving() { void this.up.clear(this, () => this.busy === this.game && this.working).then(() => this.keep()); }
  private static held(session: PlaySession) { return session.campaign.world; }
  // What changed is kept; the world it happened in, only when it is new.
  private async keep() {
    if (!this.session || this.turn) { return; } if (!EngineHost.keeps) { this.rest(); return; }
    const session = this.session, game = this.game; let at = session.keeping(this.bound);
    try {
      if (!at) { this.rest(); return; }
      // A world new to keep is keyed first, a part at a time, an act pressed meanwhile answered between (WorldKeying).
      const checkpoint = await this.worlds.standing(session, () => this.session === session && game === this.game
        && !this.turn && this.busy !== game, () => this.up.under, EngineHost.held);
      at = session.keeping(this.bound);
      if (!checkpoint || !at) { return; }
      // Marked kept before it is packed: a second keep asked meanwhile (a followed aim's) finds nothing to keep.
      session.kept(at);
      const world = this.worlds.of(checkpoint);
      const save = session.spend('checkpoint', () => JSON.stringify({ ...KeptGame.split(checkpoint, world, this.log,
        EngineHost.held(session)), ...this.bound ? { bound: this.bound } : {} }));
      // The world goes with the state until the page says it has kept it (see WorldKeying.acknowledged).
      const summary = KeptGame.summary(session.campaign, this.screen?.place.name ?? '', this.frontier && session.seed);
      const fresh = world.kept || world.sent ? undefined : { key: world.key, text: await WorldKeying.packed(world) };
      const packed = await SaveCodec.pack(save);
      // Left for another while it was packed, it is kept nowhere: the one begun is the game this page keeps.
      if (this.session !== session) { return; }
      this.post({ kind: 'saved', save: packed, summary, key: world.key, ...fresh ? { world: fresh } : {} });
      if (fresh) { world.sent = true; } this.unkept.kept();
    } catch (error) {
      if (at) { session.kept(''); }
      // A command begun before the game could be kept: it is kept after that one. Anything else is said to the page,
      // once, and tried again (KeepFailure).
      if (this.session === session && this.busy !== this.game) { this.unkept.failed(error); }
    }
    this.rest();
  }
  // The country beyond a march-stone a step away, drawn and parsed while the player reads (see Frontier.prepare); one
  // at a time, and what goes wrong is left for the crossing itself to say.
  // And what an act here could lead to, its danger reckoned while the player reads (see DangerAhead).
  // And the one beyond where a journey is bound, or the map was last asked the way to, however far (OR-5060).
  readonly danger = new DangerAhead(); private sought?: string;
  private readonly up = new EngineTakeUp(() => ({ toward: [this.bound, this.sought], screen: this.screen }),
    () => this.saving());
  private rest() {
    const s = this.up.still ? undefined : this.session;
    if (s && !this.busy) { this.ahead(); this.danger.start(s); this.up.at(s); }
  }
  private readonly worlds = new WorldKeying();
  private readonly unkept = new KeepFailure(m => this.post(m), () => this.saving());
  private ahead() { this.up.prepare(this.frontier, this.session, [this.bound, this.sought]); }
  // The page's telling: the narrator's, with a heading when the game opens and when the company comes into a country
  // it was not in before.
  private leaf(): Leaf {
    const campaign = this.session!.campaign, screen = this.screen!, opening = !this.told && !this.crossed;
    const country = screen.path.find(p => p.kind === 'region')?.name;
    // The opening is headed with the chapter its origin names ("Coming home"), or the country's name. Where the page
    // tells it apart, before the first place (OWN-17), the chapter heads that, and the place does not say it again,
    // nor why the company came, nor how it came in; the story begins with it, once.
    const chapter = Prologue.title(campaign, screen);
    // Or the lines told over the dark while the world was drawn, held as its pages (Prologue.darkly, OR-10160).
    const prologue = opening && this.apart
      ? Prologue.of(campaign, screen, chapter) ?? Prologue.darkly(screen, this.made.told()) : undefined;
    // The narrator's leaf is the revision's (read by every client as one: Narrator.leaf); the page's is headed on a
    // copy. The map's own question (TravelQuestion) is asked of its chart, never of a frame.
    const leaf: Leaf = { ...this.session!.spend('narrate', () => Narrator.shown(campaign, screen, this.told,
      this.aside.first.apart(prologue?.opening))) };
    // A fight held on its own page is told there, not again over the place; one foregone, fought through as one act
    // with no page, is told nowhere else (OP-03).
    if (this.fought && leaf.exchange?.tone === 'fight') { leaf.exchange = FightFates.held(leaf.exchange); }
    if (prologue && !this.log.length) {
      this.log.push(Prologue.entry(prologue.told, screen));
    }
    // Told apart, its pages are the session's to turn (OR-2412: the opening's focus, its first page up).
    if (prologue) { leaf.prologue = prologue.told; this.session!.open(prologue.told); }
    else if (opening) { leaf.heading = { kind: 'opening', title: chapter }; }
    else if (country && this.country && country !== this.country) { leaf.heading = { kind: 'country', title: country }; }
    if (this.told || this.crossed) { this.crossed = true; }
    this.country = country;
    if (this.resumed) { this.resumed = false; leaf.recap = KeptGame.recap(this.log, screen); }
    return leaf;
  }
  private frame(): Frame {
    const session = this.session!, campaign = session.campaign;
    // With what the page's rows draw of the journeys and no more (Itineraries.framed, OR-7965): the map's chart is laid
    // once the frame has gone (EngineChart, OR-11326).
    // And the view only the page draws (ScreenViews.paged: the rooms' plan), laid here, never on every turn's screen;
    // those its step draws (a talk's counters) are laid as its question is asked (EngineAside: QuestionAsked.drawn).
    this.screen = ScreenViews.paged(campaign, Itineraries.framed(campaign, this.screen ?? ScreenModel.build(campaign)));
    // A generated world is named on the page for the region the company is in, as it goes on past the first.
    const region = this.frontier && this.screen.path.find(p => p.kind === 'region')?.name;
    // In a fight, the company's own by their one face, as on their pages and on the scene (Portraits.member, OR-1070).
    // A foe who is someone by their own likeness, as the company is (M19-78).
    const faces = new Map([...this.turn || this.fought ? Portraits.foes(campaign) : [],
      ...Portraits.company(this.screen.party)]);
    // The words each of the company is spoken of in, for what they say and do in a fight (see Barks).
    const said = new Map(this.screen.party.flatMap(m => {
      const words = m.ref ? /pron_(he|she|they)$/.exec(CompanyPortraits.said(campaign.world, m.ref) ?? '')?.[1] : undefined;
      return words ? [[m.id, words] as const] : [];
    }));
    // Told before the story is sent: the opening is the story's first entry (see leaf). The journey held is read after
    // the page is told (coming to it lets it go), and goes on first of what the glance leads with.
    const leaf = this.leaf(), going = this.journeying();
    if (leaf.glance) {
      leaf.glance = Likenesses.with(Glance.held(leaf.glance, { ...going.bound ? { bound: going.bound } : {},
        ...leaf.recap ? { resumed: true } : {}, elapsed: this.screen.elapsed }, this.screen), this.screen);
    }
    return this.asked({ title: region ?? this.screen.title.split(' — ')[0]!, screen: this.screen,
      entries: this.log.slice(-120), leaf,
      // A fight that ended the story is held too, ahead of the end: the last act chosen in it had gone unseen, the
      // page turning to the end as it was struck (the cold playtest's "my last strike's result never shown": CMB-02).
      ...this.turn ? { combat: FightStopped.waits(CombatModel.build(this.turn.battle, BandNames.of(campaign), faces,
        { said, quick: true, moving: this.flow.running }), this.turn.battle, this.pressed, BandNames.of(campaign)) }
        : this.fought && this.told
          ? { combat: CombatModel.ended(this.fought, this.told.event.combat,
            { called: BandNames.of(campaign), faces, said }) } : {},
      opening: this.opening.filter(Boolean), atmosphere: Atmospheres.of(this.screen, Scenery.indoor(this.screen)),
      ...this.screen.running ? {} : { ending: Obituary.ending(campaign) },
      chronicle: PlayerView.chronicle(campaign)
        .map(e => ({ at: FictionalTime.at(e.at), text: e.text, detail: e.detail })),
      ...going, ...Serials.shown(campaign, this.told?.event), transcript: session.transcript });
  }
  // The frame with the question asked of it from the session's focus (OR-1451), kept as the last frame told.
  protected readonly aside = new EngineAside(() => ({ session: this.session, screen: this.screen, acting: this.up.under
    || this.busy === this.game && !this.turn && this.working }), m => this.post(m), () => this.up.heard());
  // A command of the session's own done (an aim followed, the focus), held as the last, and the game kept.
  private readonly keeping = (done: Commanded) => { this.commanded = done; this.saving(); };
  protected asked(frame: Frame): Frame { return this.aside.asked(this.session!, frame); }
  // The journey held, as the page shows it: where to, the way on from here leg by leg and how long; or, come to it
  // (by whatever way), none.
  private journeying(): Pick<Frame, 'bound'> {
    const campaign = this.session!.campaign, id = this.bound;
    if (!id || !campaign.running) { return {}; }
    const held = BoundJourney.of(campaign, id, this.boundFor);
    if (!held) { this.bound = undefined; }
    return held ?? {};
  }
}
