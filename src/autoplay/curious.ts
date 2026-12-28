import { Journey, type Offered } from '../session/journey';
import { WaysFound } from '../session/ways-found';
import { ScreenViews } from '../presentation/screen-views';
import type { Operator } from 'kyr-lang';

// What a curious player came upon in an adventure, against what its author wrote (see Curious).
export interface Reach {
  rooms: Set<string>; people: Map<string, Set<string>>; topicsOffered: Set<string>; topicsTaken: Set<string>;
  actsOffered: Set<string>; actsTaken: Set<string>; observed: Set<string>;
  // Merchants found, with what each sells; and those who only buy, with what they buy (Halm's finds, a factor's prize).
  trade: Map<string, string[]>; buyers: Map<string, string[]>;
  // Those talked to who had nothing to say the first time, and those who never had.
  mute: Set<string>; spoken: Set<string>;
  // The people seen in each room, at the busiest it was seen; steps spent waiting because nothing was new.
  // still: those waits in a row, since anything was last new (what its bound counts).
  crowd: Map<string, number>; idle: number; still: number; steps: number;
  // The watch the company first met someone, and first had something to ask.
  firstMet?: string; firstAsked?: string;
  // Why play stopped: the book closed, the steps ran out, nothing was left to do, or an error.
  ended?: string;
  // An exception thrown by the engine as a choice it offered was taken, with the step and the choice: never how a
  // walk ended, but a failure of whatever walked it (OR-723: a TypeError in the first watch's rules had read as an
  // adventure that "ended" at its first step, its one topic never offered, and nothing failed).
  error?: string;
  // What closed the book before its end, each time (a way that ends it unwarned, a fight that could not be won).
  closed: string[];
}

// A curious player (Mission 18, the owner's first priority: what of an adventure is reached in ordinary play, not
// what was written). It goes by what the page offers, as a player does: talks to everyone it meets and asks them
// everything it can, takes every way, tries everything the adventure offers to do but a fight, goes round again when
// nothing is new, and waits an hour when there is nowhere it has not been lately. It does not buy, fight or pick a
// quarrel; what it reaches is a floor, not a ceiling, of what play can reach. Bounded (Bounds), it keeps to one
// installation's rooms and acts, as a company come into a placed adventure by its way in plays it, and stops once
// what it was sent for holds (an ending reached: test/support/adventure-census).
// idle: the hours in a row it may wait with nothing new before it stops (a day, where its steps would be spent
// waiting); anything new starts the count again.
export interface Bounds { within: string; until: () => boolean; idle?: number }
export class Curious {
  static readonly refusing = /^(attack|engage|ambush|assail|drop|set_down|prepare|unequip|equip|douse|steal|threaten)/;
  private readonly talked = new Map<string, number>();
  private readonly spent = new Map<string, number>();
  private with: string | undefined;
  private readonly been = new Map<string, number>();
  private roamed = -1;
  private seeking = 0;
  private seekIdle = -1;
  static readonly seek = 12;
  // The hours waited between steps round again.
  static readonly round = 4;
  private at?: string;
  private came?: string;
  private readonly tried = new Set<string>();
  private readonly ops: Map<string, Operator>;
  readonly reach: Reach = { rooms: new Set(), people: new Map(), topicsOffered: new Set(), topicsTaken: new Set(),
    actsOffered: new Set(), actsTaken: new Set(), observed: new Set(), trade: new Map(), buyers: new Map(),
    mute: new Set(), spoken: new Set(), crowd: new Map(), idle: 0, still: 0, steps: 0, closed: [] };
  // avoid: the choices that closed the book on an earlier try, not taken again; reach: an earlier try's, added to.
  constructor(private readonly j: Journey, private readonly avoid = new Set<string>(), reach?: Reach,
    private readonly bounds?: Bounds) {
    if (reach) { this.reach = reach; }
    this.ops = new Map(j.campaign.world.module.actions.map(a => [a.id, a]));
  }
  // An act that sets someone on whoever does it, as it comes off or as it fails (it asserts assails: Sennet's challenge
  // in the ring of fire, Raingourd's keeping the gourd from Coss's casks): a fight begun, read from what the act does,
  // never from its name. The curious player picks no quarrel, so it is not tried.
  static provokes(op: Operator): boolean {
    return [...op.success, ...op.failure].some(c => c.kind === 'assert' && c.call.name === 'assails');
  }
  static named(command: string): string { return command.replace(/\(.*$/, ''); }
  private op(c: Offered): Operator | undefined { return this.ops.get(Curious.named(c.command)); }
  private get watch(): number { return (this.j as unknown as { watch(): number }).watch(); }
  async play(steps: number): Promise<Reach> {
    for (let i = 0; i < steps && this.j.campaign.running; i++) {
      // Anything new come upon (a room, someone, a topic, an act, something seen or sold) starts the count of hours
      // with nothing new again: its bound is so many hours in a row, as it says, not in all.
      if (this.record()) { this.reach.still = 0; }
      if (this.bounds?.until()) { this.reach.ended = 'what it was sent for holds'; break; }
      if (this.reach.still >= (this.bounds?.idle ?? Infinity)) { this.reach.ended = `nothing new in ${this.reach.still} hours`; break; }
      const pick = this.choose();
      if (!pick) { this.reach.ended = 'nothing to do'; break; }
      this.reach.steps++;
      try { await this.j.perform(pick.command, pick.label, pick.grave); } catch (e) {
        const error = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
        this.reach.error = `step ${this.reach.steps}, ${pick.label}: ${error}`;
        this.reach.ended = `error: ${this.reach.error}`; break;
      }
    }
    if (!this.reach.ended && !this.j.campaign.running) {
      const last = this.j.taken.at(-1);
      this.reach.ended = `the book closed at ${this.j.screen().clock}`;
      if (last) { this.reach.closed.push(`${last.label}${last.grave ? ' (warned)' : ''}: ${last.page.slice(0, 140)}`); }
    }
    this.reach.ended ??= 'steps';
    this.record();
    return this.reach;
  }
  // What has been come upon, counted: more than before is something new.
  private get known(): number {
    const r = this.reach;
    return r.rooms.size + r.topicsOffered.size + r.actsOffered.size + r.observed.size + r.trade.size + r.buyers.size
      + [...r.people.values()].reduce((n, rooms) => n + rooms.size, 0);
  }
  // Whether anything was new.
  private record(): boolean {
    const before = this.known;
    const sc = this.j.screen(), r = this.reach, clock = sc.clock;
    if (this.at !== sc.place.id) { this.came = this.at; this.at = sc.place.id; }
    if (!r.rooms.has(sc.place.id)) { this.seeking = 0; }
    r.rooms.add(sc.place.id); this.been.set(sc.place.id, this.watch);
    r.crowd.set(sc.place.id, Math.max(r.crowd.get(sc.place.id) ?? 0, sc.people.length));
    for (const p of sc.people) {
      if (!r.people.has(p.id)) { r.people.set(p.id, new Set()); }
      r.people.get(p.id)!.add(sc.place.id);
      r.firstMet ??= clock;
    }
    for (const o of sc.observed) { r.observed.add(o.id); }
    // Every counter here, as a talk with its keeper draws it (the trade, a view: ScreenViews), where the screen has
    // none laid on it.
    for (const t of sc.trade ?? ScreenViews.drawn(this.j.campaign, sc, ['trade']).trade ?? []) {
      if (t.sells.length) { r.trade.set(t.id, t.sells.map(s => s.name)); }
      else { r.buyers.set(t.id, t.buys.map(b => b.name)); }
    }
    for (const c of this.j.choices()) {
      const op = this.op(c);
      if (op?.speaker && !op.addressee) { r.topicsOffered.add(op.id); r.firstAsked ??= clock; }
      else if (op?.id.includes('__')) { r.actsOffered.add(op.id); }
    }
    return this.known > before;
  }
  // The last choice taken, which closed the book: not to be taken on the next try.
  get closer(): string | undefined { return this.j.campaign.running ? undefined : this.j.taken.at(-1)?.command; }
  private choose(): Offered | undefined {
    const all = this.j.choices().filter(c => !this.avoid.has(c.command) && this.inside(c));
    return this.converse(all) ?? this.greet(all) ?? this.attempt(all) ?? this.wander(all)
      ?? (this.reach.idle++, this.reach.still++, all.find(c => c.command === 'wait_hour'));
  }
  // Within its bounds: a way only to a room of the installation, an act only of it (talk and waiting anywhere).
  private inside(c: Offered): boolean {
    if (!this.bounds) { return true; }
    const within = this.bounds.within;
    if (/^(go|travel)\(/.test(c.command)) { return c.command.replace(/\)$/, '').split(',').at(-1)!.startsWith(within); }
    const op = this.op(c);
    return !op || op.speaker !== undefined || !op.id.includes('__') || op.id.startsWith(within);
  }
  // In talk: the next thing not yet asked, else leave. A talk over with the last of it (OR-13285) is spent as one left.
  private converse(all: Offered[]): Offered | undefined {
    const leave = all.find(c => c.command.startsWith('take_leave('));
    if (!leave) {
      if (this.with) { this.spent.set(`talk_to(${this.with})`, this.known); this.with = undefined; }
      return undefined;
    }
    const who = leave.command.slice('take_leave('.length, -1);
    this.with = who;
    const topics = all.filter(c => this.op(c)?.speaker && !this.op(c)?.addressee);
    if (topics.length) { this.reach.spoken.add(who); }
    else if (!this.reach.spoken.has(who)) { this.reach.mute.add(who); }
    const next = topics.find(c => !this.reach.topicsTaken.has(Curious.named(c.command)));
    if (next) { this.reach.topicsTaken.add(Curious.named(next.command)); return next; }
    this.spent.set(`talk_to(${who})`, this.known);
    return leave;
  }
  // Someone not talked to in the last two hours.
  private greet(all: Offered[]): Offered | undefined {
    // Not one whose talk was spent, while nothing has come to light since and half a day has not passed: met again
    // round every circuit, they had cost a bounded walk its steps (eelbell's Dyce, OR-9589).
    const c = all.find(x => x.command.startsWith('talk_to(') && (this.talked.get(x.command) ?? -99) < this.watch - 12
      && !(this.spent.get(x.command) === this.known && (this.talked.get(x.command) ?? -99) >= this.watch - 72));
    if (c) { this.talked.set(c.command, this.watch); }
    return c;
  }
  private attempt(all: Offered[]): Offered | undefined {
    const c = all.find(x => {
      const op = this.op(x);
      return op && op.id.includes('__') && !op.speaker && !this.tried.has(x.command)
        && !Curious.refusing.test(op.id.replace(/^\w+__/, '')) && !Curious.provokes(op);
    });
    if (c) { this.tried.add(c.command); this.reach.actsTaken.add(Curious.named(c.command)); }
    return c;
  }
  // A way to somewhere not yet been, the nearest such by the ways open; else round again, longest unvisited first.
  private wander(all: Offered[]): Offered | undefined {
    const goes = all.filter(c => /^(go|travel)\(/.test(c.command));
    const fresh = goes.find(c => !this.reach.rooms.has(c.command.replace(/\)$/, '').split(',').at(-1)!));
    if (fresh) { return fresh; }
    const w = this.j.campaign.world, here = w.one('at', this.j.campaign.playerActor ?? 'party')!;
    const unseen = w.module.entities.filter(e => e.type === 'place' && e.space?.kind === 'room'
      && !this.reach.rooms.has(e.id) && (!this.bounds || e.id.startsWith(this.bounds.within))).map(e => e.id);
    // Round again within its bounds alone: the way in it was led to is been, and the oldest, and a way back out to it
    // is no way it may take (windfall's road, once its way out was offered there: OR-9589).
    const again = [...this.been.entries()].filter(([p]) => p !== here && this.mine(p))
      .sort((a, b) => a[1] - b[1]).map(([p]) => p);
    // Toward a room not yet seen, never straight back where it came from: Journey.way reads only its first leg as open,
    // so two rooms each found the other on the way to a room behind a shut passage (cleave's stub and ledge: OR-9589).
    // And not for ever: a room behind a passage shut until a tide or an act may be walked toward round a longer loop
    // (eelbell's gate and weirs), so a dozen steps toward rooms unseen that find none waits for the next hour.
    if (this.seekIdle !== this.reach.idle) { this.seekIdle = this.reach.idle; this.seeking = 0; }
    const first = this.seeking < Curious.seek ? this.toward(all, here, unseen, this.came) : undefined;
    if (first) { this.seeking++; return first; }
    // One step round again for every `round` hours waited, never a round of steps with no hour between (cleave's stub
    // and ledge, walked to and fro 200 times in one evening: OR-9589).
    const due = this.reach.idle % Curious.round === Curious.round - 1;
    if (!due || this.roamed === this.reach.idle) { return undefined; }
    this.roamed = this.reach.idle;
    return this.toward(all, here, again.slice(0, 6));
  }
  private mine(place: string): boolean { return !this.bounds || place.startsWith(this.bounds.within); }
  private toward(all: Offered[], here: string, places: string[], back?: string): Offered | undefined {
    let ways = new Map<string, [string, string][]>();
    try { ways = WaysFound.of(this.j.campaign.world, here, places); } catch { /* no way anywhere now */ }
    let best: [string, string][] | undefined;
    for (const way of places.map(p => ways.get(p)).filter(w => !!w)) {
      if (way.length && way[0]![1] !== back && (!best || way.length < best.length)) { best = way; }
    }
    return best && all.find(c => c.command === `go(${best[0]![0]},${best[0]![1]})`);
  }
}
