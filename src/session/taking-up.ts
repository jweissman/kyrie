import type { Campaign } from '../campaign/campaign';
import type { Happening } from '../campaign/campaign-tick';
import { Crossing } from '../campaign/crossing';
import { PendingPlacements, type Stop } from '../campaign/pending-placements';
import { PlayerFrame } from '../presentation/player-frame';
import { PlayerView } from '../presentation/player-view';
import { Focusing } from './focus';
import { Travel } from './travel';

// What comes of a command beyond the world's act (the country beyond drawn, what the world held back taken up); and,
// where the world holds back placements (Frontier), those within reach to take up between frames, and taking them up
// (see TakingUp.near).
export interface Expander {
  expand(campaign: Campaign): Promise<unknown>;
  due?(campaign: Campaign, toward?: readonly string[]): string[];
  takeUp?(campaign: Campaign, ids: readonly string[], stop?: Stop): Promise<Happening[]>;
}
// What of the session its taking up works with: its campaign, whether a command is open in it, and its own step, kept
// in the transcript with its digest (take-up:<ids>).
// written: it is played from a record that has each taking up as a step of its own, and takes up nothing but those.
export interface Taking { readonly campaign: Campaign; readonly acting: boolean; readonly written?: boolean }

// What the world held back, taken up by the session's own step, in every client alike, so that a replay takes it up
// where it stands: what waited through the first frame (soon), what is held to its day (dueNow), and what the company
// has come within reach of (near).
export class TakingUp {
  expander?: Expander;
  private under?: Promise<void>;
  private stopping?: Stop;
  // When what is held was begun on between frames since the last command. A player who has read the page this long has
  // most of what the next presses need in; a hand that presses at once has none of it, and takes some along
  // (PendingPlacements.alongside).
  private static readonly reading = 400;
  private begun = Infinity;
  constructor(private readonly session: Taking, private readonly step: (command: string) => Promise<unknown>) {}
  // Before a command is done: what it needs of what waited through the first frame (needs), the rest taken up after it
  // by whoever comes next, the page between frames or the next command that needs it; or all of that, and with it or
  // after it what is held to its day and due.
  // And none in a game replayed from a record that has its own (written): a journey takes up nothing on its way, and is
  // kept as its legs, each of which, played again as a way gone by, had taken up what the journey passed.
  // A leg of a journey waits for all: a journey turns on none of it having come or not.
  async before(command: string): Promise<void> {
    await this.under?.catch(() => undefined);
    this.sourced();
    if (this.session.written) { return; }
    const at = Travel.journeying(this.session.campaign) ? undefined : this.acts();
    const needs = at && TakingUp.needed(at, command);
    const read = performance.now() - this.begun >= TakingUp.reading;
    this.begun = Infinity;
    if (needs) {
      const taking = needs.length || read || !at.has(command) ? needs : PendingPlacements.alongside(at.values());
      if (taking.length) { await this.taken(taking); }
      return;
    }
    await this.soon();
    const due = this.dueNow(command);
    if (due.length) { await this.taken(due); }
  }
  // What a command needs taken up before it while anything still waits (PendingPlacements.needs, OR-9363): an act, by
  // its own id or its row's, as either may be asked; and nothing, wherever any act may be done before the rest, for a
  // command of the session's own, which no part of the world changes by: turning to someone, a page of their talk or
  // taking leave (Focusing), and an aim taken up, the commonest first press of all. Leave taken of the carter as the
  // town's stories were made had waited two seconds for them. None said: it waits for all.
  private acts(): ReadonlyMap<string, readonly string[]> {
    const { campaign, acting } = this.session;
    const acts = acting ? new Map<string, readonly string[]>() : PendingPlacements.needs(campaign);
    for (const { action, choice } of acts.size ? PlayerFrame.of(campaign).rows : []) {
      const needs = acts.get(action.id);
      if (needs) { acts.set(choice.id, needs); }
    }
    return acts;
  }
  private static needed(acts: ReadonlyMap<string, readonly string[]>, command: string) {
    return acts.get(command) ?? (acts.size > 0 && Focusing.own(command) ? [] : undefined);
  }
  // Whether a command may be done before these are taken up, told while all of them still wait: the page asks it of a
  // press made as they are (EngineTakeUp.soon).
  first(): (command: string, taking: readonly string[]) => boolean { return TakingUp.goes.bind(null, this.acts()); }
  private static goes(acts: ReadonlyMap<string, readonly string[]>, command: string,
    taking: readonly string[]): boolean {
    return TakingUp.needed(acts, command)?.some(id => taking.includes(id)) === false;
  }
  // A game that holds something through its first frame, and has nowhere to take it from, is not played on without it.
  private sourced(): void {
    const { campaign, written, acting } = this.session, held = PendingPlacements.soon(campaign);
    if (written || acting || this.taker || !held.length) { return; }
    throw new Error(`This world holds back ${held.join(', ')}, and the game was given nothing to take them up from`
      + ' (PlaySession.extend: a Frontier, or AwaitedStagings of the source it was drawn from)');
  }
  // Whether the world holds anything through the first frame (PendingPlacements.soon) that this session can take up;
  // holding: and could take it up now, no command open.
  private held(): boolean { return !!this.taker && PendingPlacements.soon(this.session.campaign).length > 0; }
  holding(): boolean { return !this.session.acting && this.held(); }
  // What the world held only through the first frame, taken up by one step, in every client alike: between frames where
  // the page's host takes it up (EngineTakeUp, near), else before the first command that may not go before it (the
  // terminal, the runner, a hand pressing at once).
  // Once, whoever asks first (a command pressed while the page takes it up waits for it); never within a command. With
  // it what is held to its day and due already, one batch, projected once; and that whoever asks, a journey set out on
  // first among them, or the world would turn on whether the page had come to it before the hand did.
  // stop: as in near, for a command that may go before it, and for no other; it is then in two parts, what a press made
  // here needs and the rest (PendingPlacements.parts), and asked of each by its ids.
  async soon(stop?: Stop): Promise<void> {
    if (this.under) { return this.under; }
    if (!this.holding()) { return; }
    if (stop) { this.begun = performance.now(); }
    const { campaign } = this.session, ids = PendingPlacements.soon(campaign, PendingPlacements.dueNow(campaign));
    const taking = this.under = this.parted(stop ? PendingPlacements.parts(campaign, ids) : [ids], stop)
      .finally(() => { if (this.under === taking) { this.under = undefined; } });
    return taking;
  }
  private async parted(parts: readonly (readonly string[])[], stop?: Stop): Promise<void> {
    for (const ids of parts) { await this.taken(ids, stop && stop.bind(undefined, ids)); }
  }
  // What the company has come within reach of, taken up between frames, while the player reads (OR-6680): the command
  // that then comes near them finds them in the world and pays nothing for them (a1's way to the tower had taken three
  // up, 300-400 ms of the act). Nothing, where nothing is due or a command is open. What they say in the watch they are
  // taken up in is told with the next command, as what was taken up after a command is told with it (PendingPlacements:
  // heard, as it nears).
  // toward: where one act could bring the company (see PendingPlacements.due), besides where its offered acts go: the
  // host's walks and journeys, the way bound for.
  // stop: asked as it goes; where it says so, it is given up and the world put back as it was (see EngineTakeUp).
  async near(toward: readonly string[] = [], stop?: Stop): Promise<boolean> {
    const { campaign, acting } = this.session;
    // What the world held through the first frame goes first, alone (see soon); then what is due.
    if (this.holding()) { await this.soon(); PlayerView.observe(campaign); return true; }
    if (acting || !this.expander?.takeUp || !this.expander.due) { return false; }
    const goes = campaign.offered().flatMap(a => Crossing.whither(a) ?? []);
    const due = this.expander.due(campaign, [...goes, ...toward]);
    if (!due.length) { return false; }
    await this.taken(due, stop);
    // What the company perceives now, worked out while the player still reads: the next command asks it first (as
    // the frame had it before the step), and would work it out then (a1's first way after one: 80 ms). Left to that
    // command where it is made already; what it may do, and what it sees, each in a turn of its own.
    if (await stop?.()) { return true; }
    campaign.offered();
    if (!await stop?.()) { PlayerView.observe(campaign); }
    return true;
  }
  private async taken(ids: readonly string[], stop?: Stop): Promise<void> {
    this.stopping = stop;
    try { await this.step(`take-up:${ids.join(',')}`); } finally { this.stopping = undefined; }
  }
  // What the world holds to its day (PendingPlacement.due) that is due now, taken up by the session's own step before
  // the next command, in every client alike, as the page's host takes it up between frames (EngineTakeUp): the
  // terminal and the runner had taken it after the command that brought it, whose own record then lacked it (OR-9360).
  // Never as a journey sets out or within its legs (Travel.journeying), which draw nothing of it.
  private dueNow(command: string): string[] {
    const { campaign, acting } = this.session;
    const journeying = command.startsWith('travel:') || Travel.journeying(campaign);
    return acting || !this.taker || journeying ? [] : PendingPlacements.dueNow(campaign);
  }
  // The step's own work: these taken up, from where the session's own world is and never another's (OR-13894: a game
  // given no source had read whichever world the process had assembled last, and met that one's people).
  async join(command: string): Promise<void> {
    const { taker } = this, ids = command.slice('take-up:'.length).split(',').filter(Boolean);
    if (!taker) { throw new Error(`Nothing held back can be taken up here (${command})`); }
    await taker(this.session.campaign, ids, this.stopping);
  }
  get taker(): Expander['takeUp'] { const e = this.expander; return e?.takeUp?.bind(e); }
}
