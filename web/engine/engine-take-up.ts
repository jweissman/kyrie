import type { Module } from 'kyr-lang';
import type { Expander, PlaySession } from '../../src/session/play-session';
import { CommandCarrier } from '../../src/session/command-carrier';
import { CommandCoordinator } from '../../src/session/command-coordinator';
import type { Frontier } from '../../src/world/frontier';
import type { Campaign } from '../../src/campaign/campaign';
import { OwedChecks } from '../../src/campaign/owed-checks';
import { FallAwaited } from '../../src/campaign/fall-awaited';
import { PlayCensus } from '../../src/presentation/play-census';
import type { Request } from '../../src/creation/protocol';
import type { Screen } from '../../src/presentation/screen-types';
import { Itineraries } from '../../src/presentation/itinerary';
import { FightBudget } from '../../src/presentation/fight-budget';
import { Supposed } from '../../src/campaign/supposed';
import type { CampaignView } from '../../src/campaign-view';
import { AttentionReads } from '../../src/presentation/attention-reads';
import { Narrator } from '../../src/presentation/narrator';
import { ScreenViews } from '../../src/presentation/screen-views';
import { PlayerView } from '../../src/presentation/player-view';
import { ScreenModel } from '../../src/ui/screen-model';
import type { DangerAhead } from './danger-ahead';
import { PresentationResources } from '../../src/ports/presentation-resources';
import { HexBoundary } from '../../src/hex-boundary';
import { JoinOrder } from '../../src/campaign/join-order';
import { WorldKeying } from './world-keying';
import { Scenarios } from '../scenarios';

// What the world held back that the company has come within reach of, taken up between frames (OR-6680), while the
// player reads: once the game is kept after a frame, and the player has been reading for a moment (grace: a hand
// pressing on at once is answered as it was, the world not grown under it), the session's own step (PlaySession.takeUp:
// take-up:<ids>) is taken, charged to the last command's receipt as the country beyond prepared is, and the game kept
// again (again). A command pressed meanwhile gives it up at its next module, the world put back (yieldTo), and takes up
// what it comes near itself, as before.
// None of it is begun before the authored texts are in (AuthoredTexts.held), nor asks for them: a press made meanwhile
// would wait for their fetch. A press that needs them asks itself; once they are in, all of it is begun as after a
// frame (engine-worker.ts, OR-13481).
export class EngineTakeUp {
  private taking?: Promise<boolean>; private yielding = false;
  // The command pressed meanwhile, where the page said it; and whether what waited through the first frame was given
  // up for one (soon).
  private pressed = ''; private givenUp = false;
  // reach: the way bound for or asked after, and the frame (where its walks and journeys go: a journey is one command).
  // again: the game kept again, once something is taken up.
  constructor(private readonly reach: () => { toward: (string | undefined)[]; screen?: Screen },
    private readonly again: () => void) {}
  // A frontier's expansion, with what it holds back within reach and its taking up (PlaySession's Expander).
  static of(f: Frontier, expand: (campaign: Campaign) => Promise<unknown>): Expander {
    return { expand, due: f.due.bind(f), takeUp: f.takeUp.bind(f) };
  }
  static grace = 400;
  private asked = 0; private timer?: ReturnType<typeof setTimeout>;
  at(session: PlaySession): void {
    const asked = ++this.asked;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      // After anything being taken up now. Dropped for it, nothing had armed this again, and the stories come near were
      // left for the next press to make (OR-12321).
      void this.settled().then(() => this.ready(session, asked))
        .then(ready => ready && Scenarios.texts.held && !this.taking && this.run(session))
        .then(took => took ? this.again() : this.checked(session, asked));
    }, EngineTakeUp.grace);
  }
  // The checks a life begun in the page owes (OwedChecks, OR-12320), made last of all that is done while the player
  // reads, since no page and no press waits on their answer: a step at a time, given up where a press comes, gone on
  // with when the player next reads. Nothing is held between two steps: no take-up is under way and no command open, so
  // a keep goes on beside them (OR-12299). One that fails is said as an act the engine could not carry out is: counted,
  // for the census and /health, and thrown under a spec (PlayCensus.refused).
  private async checked(session: PlaySession, asked: number): Promise<void> {
    const steps = EngineTakeUp.owed(session);
    while (asked === this.asked) {
      const charged = session.charging('background');
      try { if (steps.next().done) { return; } } finally { charged(); }
      await this.heard();
    }
  }
  static owed(session: PlaySession): Generator<void> {
    return OwedChecks.steps(session.campaign, error => { PlayCensus.refused(error, 'check'); });
  }
  // And what the attention reads of every act of the module, worked out in the same slot (AttentionReads.ready: the
  // first telling leg's cold scans), carried to what the taking up joins. A step at a time, as the rest is (readAhead):
  // given up where a press comes (OR-10803).
  private async ready(session: PlaySession, asked: number): Promise<boolean> {
    const steps = this.about(session);
    for (let left = true; left && asked === this.asked;) {
      const charged = session.charging('background');
      // What fails is left for the leg that needs it to say.
      try { left = !steps.next().done; } catch { left = false; } finally { charged(); }
      if (left) { await this.heard(); }
    }
    return asked === this.asked;
  }
  private *about(session: PlaySession): Generator<void> {
    yield* EngineTakeUp.standing(session);
    const { screen } = this.reach();
    if (screen) { yield* EngineTakeUp.beside(session, screen, this.stoodAt(session)); }
  }
  // The ways on nobody of the company has walked, each asked as if it stood where the way leads (Supposed): the page of
  // each that the question now asked has a row for is read whole, and of the rest, only what is on offer there. A
  // green has fifteen ways on, and the page of each holds a megabyte. Once for each place, since what is slow of it is
  // the first asking, and again once something is taken up (a module joined is another world's, and nothing read of the
  // one before is kept: KeptReading).
  private stood?: { module: Readonly<Module>; at: Set<string> };
  private stoodAt({ campaign: { module } }: PlaySession): Set<string> {
    if (this.stood?.module !== module) { this.stood = { module, at: new Set() }; }
    return this.stood.at;
  }
  private static *beside(session: PlaySession, screen: Screen, stood: Set<string>): Generator<void> {
    const rows = new Set(session.told?.question.place?.rows.map(r => r.id));
    for (const { destination: { id }, visited, blocked } of screen.exits) {
      const row = `exit:${id}`, whole = rows.has(row);
      if (visited || blocked || stood.has(row) || (!whole && stood.has(id))) { continue; }
      yield;
      const there = new Supposed(session.campaign, id);
      yield* there.opening();
      if (whole) { yield* EngineTakeUp.supposed(there); } else { there.offered(); }
      stood.add(whole ? row : id);
    }
  }
  // The first of them the page has a row for, read as soon as the frame has gone (EngineNear): whoever presses on at
  // once presses that, and the rest of what is read ahead waits until the player has been reading a while (grace).
  *near(session: PlaySession, screen: Screen): Generator<void> {
    const stood = this.stoodAt(session), rows = session.told?.question.place?.rows.map(r => r.id) ?? [];
    const first = rows.flatMap(row => screen.exits.filter(e => `exit:${e.destination.id}` === row))
      .find(e => !e.visited && !e.blocked && !stood.has(`exit:${e.destination.id}`));
    if (first) { yield* EngineTakeUp.beside(session, { ...screen, exits: [first] }, stood); }
  }
  // The page of a place the company does not stand at, but for its dangers, which are reckoned a fight at a time
  // (DangerAhead): a page that waits on one is read as far as that, and the rest left to the step.
  private static *supposed(c: CampaignView): Generator<void> {
    const steps = EngineTakeUp.page(c);
    while (FightBudget.unreckoned(() => !steps.next().done)) { yield; }
  }
  // The bands whose fall something waits on, first: what the first fight reckoned reads of the module whole, and every
  // module joined to it after carries (FallAwaited, OR-127). Read as the start was made, it had stood between Play and
  // the first press answered, which reads none of it (OR-13225).
  private static *standing(session: PlaySession): Generator<void> {
    yield void FallAwaited.of(session.campaign.module, '');
    yield AttentionReads.ready(session.campaign);
    yield* EngineTakeUp.cast(session);
  }
  // Who is painted in what, given to everyone the world holds at once: a life whose first page shows no one had paid
  // for it within its first way into a town, a sixth of the act (OR-5350). Kept with the world, so asked again it is
  // nothing.
  static cast(session: PlaySession): Iterable<void> { return PresentationResources.sittings().ready(session.campaign); }
  run(session: PlaySession): Promise<boolean> {
    if (this.taking) { return this.taking; }
    // Its journeys the map's too, where it is had, laid by now or laid here (Itineraries.charted).
    const charged = session.charging('background'), { toward, screen: shown } = this.reach();
    const screen = shown && Itineraries.charted(session.campaign, shown);
    const ids = [...toward,
      ...[...screen?.around ?? [], ...screen?.destinations ?? [], ...screen?.roads ?? []].map(d => d.id)];
    this.yielding = false;
    const taking = this.taking = session.takeUp(ids.filter((x): x is string => !!x), () => this.pressing())
      .then(async took => { if (took) { await this.readAhead(session); } return took; })
      .catch(() => false).finally(() => { if (this.taking === taking) { this.taking = undefined; } charged(); });
    return taking;
  }
  // What the next frame reads of what was taken up, worked out while the player still reads (where the company is,
  // and its glance): the turn after a take-up had paid it cold (OR-7850: a still turn's glance 350 to 530 ms in the
  // quality walk, the leg's whole expansion when it was taken up within a journey's leg). A step at a time, a press
  // heard between them and the rest then left to it: in one piece, half a second after a country's taking up, a press
  // made meanwhile had waited behind the whole of it (OR-7614: taproom returns 650 ms queued).
  private async readAhead(session: PlaySession): Promise<void> {
    if (this.yielding) { return; }
    const c = session.campaign, steps = this.led(session);
    try {
      while (!this.yielding && session.campaign === c && !steps.next().done) { await this.heard(); }
    } catch { /* the next frame says it */ }
  }
  // And last, the step that the page leads with, tried (CommandCoordinator.tried) once in the worker's life: in one
  // piece, and so after all that a press need not wait behind.
  private tried = false;
  private *led(session: PlaySession): Generator<void> {
    yield* EngineTakeUp.reading(session, this.stoodAt(session));
    if (this.tried) { return; }
    this.tried = true;
    yield;
    const row = session.told?.question.place?.rows.find(r => r.id.startsWith('exit:'));
    const act = row?.command && CommandCoordinator.given(session.campaign, row.command)?.act;
    if (act) { CommandCoordinator.tried(session.campaign, act); }
  }
  static *reading(session: PlaySession, stood = new Set<string>()): Generator<void> {
    const c = session.campaign;
    yield* EngineTakeUp.standing(session);
    yield HexBoundary.ready(c.module);
    yield EngineTakeUp.sorted();
    const screen = yield* EngineTakeUp.page(c);
    yield;
    yield* EngineTakeUp.beside(session, screen, stood);
    // The game is kept next (EngineHost.rest), and a press made then waits for it.
    yield* JoinOrder.ahead(c);
  }
  // What a page is built from, each part in a turn of its own: what is offered, what is perceived, what its rows ask of
  // the world, the screen, the rooms' plan the frame lays beside it (a place taken up has it laid out again), and what
  // is told.
  private static *page(c: CampaignView): Generator<void, Screen> {
    yield void c.offered();
    yield void PlayerView.observe(c);
    yield void ScreenModel.rows(c);
    const screen = ScreenModel.build(c);
    yield;
    void ScreenViews.paged(c, screen);
    yield;
    Narrator.leaf(c, screen);
    return screen;
  }
  // Two names compared as their language sorts them: the first such comparing in a worker builds the tables it is made
  // by, 8 ms of a life's first way (31 on a busy machine), where the ways on are sorted by name (OR-5350).
  static sorted(): void { void 'a'.localeCompare('b'); }
  // All of it at once, for what is measured with no page (scripts/quality/walk-timings.ts).
  static read(session: PlaySession): void {
    try { Array.from(EngineTakeUp.reading(session)); } catch { /* the next frame says it */ }
  }
  // The country beyond a march-stone a step away, drawn and parsed while the player reads (see Frontier.prepare); one
  // at a time, and what goes wrong is left for the crossing itself to say. And the one beyond where a journey is bound,
  // or the map was last asked the way to, however far (OR-5060: toward).
  preparing?: Promise<void>;
  // A world with no frontier of its own (a campaign named: a1) takes up what it held through the first frame at once
  // after it all the same, never 400 ms on (at), where the first press had come first and paid for it (OR-8825).
  prepare(frontier: Frontier | undefined, session: PlaySession | undefined, toward: (string | undefined)[]): void {
    if (!session || this.preparing || !Scenarios.texts.held) { return; }
    if (!frontier) { if (session.holding()) { void this.soon(session); } return; }
    // What the world held through the first frame taken up first (soon): the country beyond is drawn from the world
    // as it will stand (its names, its paintings, what it holds back), not as it stood at the start.
    const charged = session.charging('background'), left = this.leaving();
    const preparing = this.preparing = this.soon(session)
      .then(() => this.givenUp ? undefined : frontier.prepare(session.campaign, toward, left))
      .catch(() => undefined)
      .finally(() => { if (this.preparing === preparing) { this.preparing = undefined; } charged(); });
  }
  // The game left for another (EngineHost.abandon): what was being taken up or prepared for it is given up at its next
  // step, and holds up nothing of the one begun. It had gone on to its end behind the new life, seconds of a country
  // drawn that nobody would come to, and the new one's own was not begun until it had. ended: what is still ending.
  private games = 0; private ended?: Promise<unknown>;
  leave(): void {
    this.games++;
    if (this.preparing) { this.ended = Promise.all([this.ended, this.preparing]); this.preparing = undefined; }
    void this.yieldTo();
  }
  // Whether the game now played has been left since, or let go of with its host (letGo).
  private leaving(): () => boolean { return this.left.bind(this, this.games); }
  private left(game: number): boolean { return this.still || game !== this.games; }
  // What the world held through the first frame (PlaySession.soon), taken up at once after it, as what is being taken
  // up: a command pressed, a keep or a grant waits for it (settled). It is given up only for a command that needs none
  // of the part being made (first: a word to the carter on the road in had waited two seconds for the town's stories,
  // OR-9363, and a step onto a green none of them was on for as long, OR-7850), and is then begun again after that
  // command's frame, as after the first (clear). A press is heard between one module and the next (asks): the installs
  // wait for nothing but each other, and a press made as they ran had waited for the last of them. What the next frame
  // would read of it is worked out after another such turn, and left to the press where one was made (OR-7110: the
  // first press of a life had waited a fifth of a second behind it).
  soon(session: PlaySession): Promise<boolean> {
    if (this.taking) { return this.taking; }
    const charged = session.charging('background'), first = session.first(), left = this.leaving();
    this.yielding = this.givenUp = false;
    const taking: Promise<boolean> = this.taking = session.soon((taking = []) => this.asks({ first, left }, taking))
      .then(() => this.warmed(session), () => { this.givenUp = this.yielding; return false; })
      .finally(() => { if (this.taking === taking) { this.taking = undefined; } charged(); });
    return taking;
  }
  // Given up for any press that may go before it, and where the game it is for has been left.
  private async asks({ first, left }: { first: ReturnType<PlaySession['first']>; left: () => boolean },
    taking: readonly string[]): Promise<boolean> {
    return await this.pressing() && (left() || first(this.pressed, taking));
  }
  // Whether a press has been made since this began, one waiting heard first. What is come near was asked it at every
  // module and heard none, its installs waiting for nothing but each other: 90 to 430 ms a turn on a1's first ways.
  private async pressing(): Promise<boolean> {
    if (!this.yielding) { await new Promise<void>(EngineTakeUp.turn); }
    return this.yielding;
  }
  // A turn of the loop with no timer, which a browser may slow in a tab put away (a dozen of them had left the batch
  // to the press made on coming back to it): a message sent to itself, heard after those already come. Bun hears its
  // own before any other, and has setImmediate instead.
  private static turn(this: void, go: () => void): void {
    if (typeof setImmediate === 'function') { setImmediate(go); return; }
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = go;
    port2.postMessage(0);
  }
  // What is being taken up, if anything: the world stands half made between two of its modules, and nothing reads it
  // then but a press that has it given up. What the page asks of it waits (waits, by the request), as a keep does
  // (first), and what is laid beside a frame (EngineBetween).
  get under(): Promise<unknown> | undefined { return this.taking; }
  static readonly waits = new Set<Request['kind']>(['plan', 'unbind', 'receipts', 'earn']);
  private async warmed(session: PlaySession): Promise<boolean> {
    await this.heard();
    await this.readAhead(session);
    return true;
  }
  // The way clear for the game to be kept (EngineHost.saving): what the world held through the first frame taken up,
  // and any press made meanwhile done, its game the one kept: a new life's first writing out is a third of a second.
  // A game new to keep, and not yet pressed, waits a moment longer: its first press may be on its way across from the
  // page (crossing: made on a first frame already drawn, it is sent as the start's answer comes, 1 to 10 ms after it
  // on CI's runner).
  async clear(host: { readonly played: PlaySession | undefined }, acting: () => Promise<unknown> | false):
    Promise<void> {
    await WorldKeying.turn();
    const session = host.played;
    const fresh = session !== this.cleared && !session?.transcript.steps.some(s => !CommandCarrier.taking(s.command));
    this.cleared = session;
    // Never begun again over a press that waits on its being given up: both wake at once, and begun first, the press
    // was done with the session busy, and failed (the mill's oubliette, by its gold: OR-12299).
    let moment = fresh ? EngineTakeUp.crossing : 0;
    do {
      for (let act = acting(); act; act = acting()) { await act; }
      await this.first(host.played); await this.heard(moment); moment = 0;
    } while (acting() || this.owing(host));
  }
  // What a keep waits for besides a press: what is being taken up, or was given up for a press now done and is to be
  // taken up again. The press answered within the moment waited in `clear`, the keep had gone on in the midst of
  // them, and the page said that the game could not be kept (OR-12299).
  private owing(host: { readonly played: PlaySession | undefined }): Promise<unknown> | boolean {
    return this.taking ?? (this.givenUp && !this.still && !!host.played?.holding());
  }
  private cleared?: PlaySession;
  // A turn of the worker's loop, for a press made during a long step to be heard before the next; over at once
  // where one is (yieldTo), so that no press waits on a timer, which a browser may slow in a tab put away.
  heard(ms = 0): Promise<void> {
    return new Promise(resolve => { this.wakes.push(resolve); setTimeout(resolve, ms); });
  }
  private wakes: (() => void)[] = [];
  private wake() { for (const go of this.wakes.splice(0)) { go(); } }
  static crossing = 50;
  // What the world held through the first frame, taken up now where nothing holds it off (EngineHost.saving); and
  // whatever is being taken up already, waited for.
  first(session: PlaySession | undefined): Promise<unknown> {
    return !this.still && Scenarios.texts.held && session?.holding() ? this.soon(session) : this.settled();
  }
  // Settled: whatever is being taken up, taken up.
  settled(): Promise<unknown> { return this.taking ?? Promise.resolve(); }
  // A command pressed: what is being taken up is given up at its next module and put back (the command that then
  // comes near takes it up as before), so that no press waits on more than one module's install; what waited through
  // the first frame, only for a press that may go before it (soon).
  yieldTo(pressed = ''): Promise<unknown> {
    this.asked++; this.yielding = !!this.taking; this.pressed = pressed; this.wake();
    return this.settled();
  }
  // Let go (EngineHost.letGo): nothing more armed while the player reads (taken up, prepared, its danger reckoned)
  // until the host is asked again (still), and what is under way given up at its next step, as for a press, since
  // nobody will read it: finished, the countries drawn ahead had been waited for twenty seconds as a spec ended
  // (OR-14062).
  still = false;
  async letGo(danger: DangerAhead): Promise<void> {
    this.still = true; clearTimeout(this.timer); danger.stop();
    await this.yieldTo(); await danger.done; await this.preparing; await this.ended;
  }
}
