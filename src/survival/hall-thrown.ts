import type { ArenaAbility } from 'kyr-lang';
import { HallClock } from './hall-clock';
import { HallCrowd } from './hall-crowd';
import { HallFlown } from './hall-flown';
import { HallRules } from './hall-rules';
import { HallSpace } from './hall-space';
import type { Body, Ground, Happening, Harms, Place } from './hall-types';

// What the thrown ask of the fight: its ground; the foes there are; to be told; and to have the rules settle how hard
// one is struck by another, who has come so far with so much of its way left. touched: two have come together; passes:
// one is so near to a place, on its way; sinks: one has gone over an edge, and is gone.
interface Fight { ground: Ground; foes(): readonly Body[]; say(what: Happening): void;
  touched(by: Body, on: Body): void;
  passes(at: Place, round: number, way: Place): void;
  sinks(body: Body, how: Sunk): void;
  strikes(on: Body, by: string, how: { way: Place; rest: number }): void }
// How one goes down over an edge: from where, which way, how many squares in a second yet, and how far down; and the
// last place that it was at with a floor under it.
export interface Sunk { at: Place; way: Place; pace: number; deep: number; from: Place }
// How far one is thrown; how much of it is the blow's own; and whether it was by somebody thrown. far: how far one goes
// at the most, if further than a blow throws anybody; many: how many they strike on their way, who were thrown by hand.
// low: along the floor, as one goes who slips.
export interface Thrust { squares: number; back?: number; spent?: boolean; far?: number; many?: number;
  low?: true }
// One on its way: how far it goes in a tick; for how many more it is off the floor; whether it is dead; whom it has
// met; how many more it strikes: none, once it has struck one, or if it was itself struck by somebody thrown; what it
// keeps of its way for each; once it lies, at which tick it is up again; and, past an edge, where it went over. falls:
// how far down the floor is that it comes to, while it is on its way down there (Ground.high).
interface Flight { body: Body; by: Place; air: number; dead: boolean; met: Set<string>; strikes: number;
  keeps: number;
  until?: number; from?: Place; falls?: number | undefined; way?: Place }

// Whoever is struck hard goes with the blow (DR-729, OR-14347): off the floor and along it, until they come to rest, or
// to a wall; the first they meet is struck by them and goes on in their place, less far, and strikes nobody: a blow's
// force is not more for each who hands it on. Nothing in it is left to chance, but for the dice of the harm, which are
// the rules'.
export class HallThrown {
  // How many squares one goes for a blow that took all that they have at the most, past what it throws back
  // by itself (Slot.back); and further than far nobody goes.
  private static readonly goes = { all: 1.8, far: 6 } as const;
  // Less than this and one who lives is only put back (HallCrowd.flings); who dies goes as far at the least as dies.
  private static readonly least = { lives: 1.5, dies: 0.7 } as const;
  // How wide one is that is heavy, and how much of the way such a one goes.
  private static readonly heavy = { round: 0.7, part: 0.3 } as const;
  // How much of its way one goes in the air (HallFlown); and how much of its pace it keeps as it comes down, and in
  // each tick that it slides.
  private static readonly air = { part: 0.8 } as const;
  private static readonly slides = { first: 0.55, keeps: 0.75, least: 0.02 } as const;
  // For how long one lies, in seconds, before it is up.
  private static readonly lies = 0.5;
  // How much of its way one goes on with that has struck somebody, and if it was thrown by hand; how much of it they
  // are given; what the floor gives one that was; and no less than so many squares are enough to strike anybody with.
  private static readonly gives = { keeps: 0.5, thrown: 0.84, on: 0.7, least: 0.6, floor: 3 } as const;
  private all: Flight[] = [];
  constructor(private readonly fight: Fight) {}
  has(body: Body): boolean { return this.all.some(f => f.body === body); }
  // Where whatever one leaves lies: where they are, or where they went over an edge.
  lies(body: Body): Place { return this.all.find(f => f.body === body)?.from ?? body.at; }
  get dead(): readonly Body[] { return this.all.filter(f => f.dead).map(f => f.body); }
  // The harm one does who comes to a wall, or to somebody, with so many squares of its way left: the books' die for
  // each ten feet of a fall.
  static harm(rest: number): ArenaAbility {
    return { id: 'thrown', name: 'Thrown', effects: [{ kind: 'damage', target: 'enemy',
      damageType: 'bludgeoning', amount: { kind: 'deem',
        expression: `${Math.max(1, Math.round(rest / 2))}d6` } }] };
  }
  // By a blow, as it was told.
  struck(on: Body, { harm, most, way, with: what }: Harms, back = 0): void {
    const { goes } = HallThrown;
    // Who is struck by another who was thrown has no more than that one gives.
    if (!way) { return; }
    const spent = what === 'thrown';
    this.throws(on, way, { squares: spent ? back : harm / most * goes.all + back, back, spent });
  }
  // back: how much of it is the blow's own, and puts back one who is not struck hard enough to fly.
  throws(on: Body, way: Place, { squares, back = squares, spent = false, far: most, many = 1, low }: Thrust): void {
    const { least, heavy, air, goes, gives } = HallThrown, dead = !HallRules.up(on.fighter);
    const own = Math.min(most ?? goes.far, squares) * (on.round < heavy.round ? 1 : heavy.part);
    if (!dead && own < least.lives) { if (back) { HallCrowd.flings(on, way, back); } return; }
    const far = Math.max(least.dies, own), lasts = HallFlown.lasts(far), ticks = Math.round(lasts * HallClock.ticks);
    const pace = far * air.part / ticks, was = this.all.find(f => f.body === on);
    // One that is in the air already goes on as it does, unless it is struck the harder.
    if (was && !was.dead && dead) { was.dead = true; }
    if (was && was.until === undefined && Math.hypot(...was.by) >= pace) { return; }
    this.all = this.all.filter(f => f !== was);
    delete on.flung;
    this.all.push({ body: on, by: [way[0] * pace, way[1] * pace], air: ticks, dead,
      strikes: spent ? 0 : many, keeps: most ? gives.thrown : gives.keeps, met: new Set([on.fighter.id]) });
    this.fight.say({ kind: 'flies', who: on.fighter.id, at: on.at, way, far, lasts,
      ...low && { low } });
  }
  on(tick: number): void {
    for (const flight of [...this.all]) {
      // By a wound, or as they burn, and by no blow.
      if (!HallRules.up(flight.body.fighter)) { flight.dead = true; }
      if (flight.until === undefined) { this.goes(flight, tick); } else if (tick >= flight.until) {
        this.ends(flight);
        this.fight.say({ kind: 'rises', who: flight.body.fighter.id });
      }
    }
  }
  private ends(flight: Flight): void { this.all = this.all.filter(f => f !== flight); }
  private goes(flight: Flight, tick: number): void {
    // Somebody may be killed on their way, as by a fire that they are in.
    if (!HallRules.up(flight.body.fighter)) { flight.dead = true; }
    const { body, by } = flight, { slides } = HallThrown, pace = Math.hypot(...by), many = Math.ceil(pace / 0.25);
    for (let i = 0; i < many && !this.stops(flight, [flight.by[0] / many, flight.by[1] / many]); i++) {
      this.meets(flight);
    }
    if (flight.falls !== undefined && !this.lands(flight, Math.hypot(...flight.by))) { return; }
    flight.air--;
    if (this.sinks(flight)) { return; }
    if (flight.air < 0) { flight.by = [flight.by[0] * slides.keeps, flight.by[1] * slides.keeps]; }
    if (flight.air === 0) {
      flight.by = [flight.by[0] * slides.first, flight.by[1] * slides.first];
      if (flight.keeps === HallThrown.gives.thrown) { this.comesDown(flight); }
    }
    if (flight.air > 0 || Math.hypot(...flight.by) > slides.least) { return; }
    this.fight.say({ kind: 'drops', who: body.fighter.id, at: body.at });
    if (flight.dead) { this.ends(flight); } else { flight.until = tick + HallThrown.lies * HallClock.ticks; }
  }
  // Over the edge of a terrace, until there is the lower floor under them. Whoever a wall has stopped there falls
  // straight down.
  private lands(flight: Flight, pace: number): boolean {
    const { body, body: { at, round }, falls = 0 } = flight, { ground, say, strikes } = this.fight;
    const { drop } = HallThrown;
    const way = flight.way ?? HallThrown.way(flight.by), stood = ground.stood(at, round);
    if (pace && HallSpace.far(stood, at) >= 0.05) { return false; }
    if (!pace) { body.at = ground.stood([at[0] + way[0] * round * 2, at[1] + way[1] * round * 2], round); }
    flight.falls = undefined;
    [flight.air, flight.by] = [1, [way[0] * drop.keeps, way[1] * drop.keeps]];
    say({ kind: 'tumbles', who: body.fighter.id, at: body.at, way, deep: falls });
    if (!flight.dead) { strikes(body, body.fighter.id, { way, rest: falls * drop.hurts }); }
    flight.dead = !HallRules.up(body.fighter);
    return true;
  }
  // What one who has come down a terrace has left of its way, in squares to a tick; how many squares of a way along
  // the floor each that it has come down is as good as; how far down is an edge; how far past themselves the lower
  // floor is; and the least they go over it at.
  private static readonly drop = { keeps: 0.09, hurts: 1, least: 1, reach: 0.7, pace: 0.12 } as const;
  // Whether they go over an edge here, with a lower floor past it: they do so once, and are on their way down then.
  private drops(flight: Flight, to: Place): boolean {
    const { ground } = this.fight, { body: { at, round } } = flight;
    if (flight.falls !== undefined || !ground.high) { return flight.falls !== undefined; }
    const [x, y] = HallThrown.way(flight.by), on = round + HallThrown.drop.reach;
    const past: Place = [to[0] + x * on, to[1] + y * on], deep = ground.high(at) - ground.high(past);
    if (deep < HallThrown.drop.least || ground.stopped?.(past) || !HallSpace.goes(ground, at, past)) { return false; }
    const pace = Math.max(HallThrown.drop.pace, Math.hypot(...flight.by));
    Object.assign(flight, { falls: deep, way: [x, y], by: [x * pace, y * pace] });
    return true;
  }
  // Past an edge nothing bears them, and they go down there once they are no longer in the air.
  private sinks(flight: Flight): boolean {
    const { body, body: { at }, by, air, from = at } = flight;
    const deep = air > 0 ? undefined : this.fight.ground.deep?.(at);
    if (deep === undefined) { return false; }
    this.ends(flight);
    this.fight.sinks(body, { at, way: HallThrown.way(by), pace: Math.hypot(...by) * HallClock.ticks, deep, from });
    return true;
  }
  // Whether it is over an edge, or comes to one: whatever stops a body there is that it has no floor.
  private over({ body: { round } }: Flight, to: Place, stood: Place): boolean {
    const { ground } = this.fight, [x, y] = to, off = HallSpace.far(stood, to) || 1, on = round + 0.1;
    return ground.deep?.(to) !== undefined
      || ground.deep?.([x + (x - stood[0]) / off * on, y + (y - stood[1]) / off * on]) !== undefined;
  }
  // Whoever was thrown by hand is hurt by the floor.
  private comesDown(flight: Flight): void {
    const { body, dead, by } = flight, { floor: rest } = HallThrown.gives;
    if (!dead) { this.fight.strikes(body, body.fighter.id, { way: HallThrown.way(by), rest }); }
    flight.dead = !HallRules.up(body.fighter);
  }
  private static way([x, y]: Place): Place {
    const pace = Math.hypot(x, y) || 1;
    return [x / pace, y / pace];
  }
  // How many squares of its way are left.
  private static rest({ by, air }: Flight): number {
    const { first, keeps } = this.slides, slid = 1 / (1 - keeps);
    return Math.hypot(...by) * (air > 0 ? air + first * slid : slid);
  }
  // On by a part of its way; or a wall is there, which it strikes, and falls down before.
  private stops(flight: Flight, [x, y]: Place): boolean {
    const { body } = flight, { ground } = this.fight, to: Place = [body.at[0] + x, body.at[1] + y];
    const stood = ground.stood(to, body.round);
    const over = this.over(flight, to, stood), up = HallSpace.goes(ground, body.at, to);
    if (up && (over || HallSpace.far(stood, to) < 0.05 || this.drops(flight, to))) {
      if (over) { flight.from ??= body.at; }
      body.at = to;
      this.fight.passes(to, body.round, HallThrown.way(flight.by));
      return false;
    }
    const rest = HallThrown.rest(flight), way = HallThrown.way(flight.by);
    flight.by = [0, 0];
    this.fight.say({ kind: 'slams', who: body.fighter.id, at: body.at, way, hard: rest });
    if (!flight.dead && rest > HallThrown.gives.least) { this.fight.strikes(body, body.fighter.id, { way, rest }); }
    if (!HallRules.up(body.fighter)) { flight.dead = true; }
    return true;
  }
  // Whoever it meets for the first time is struck, and goes on by some of what it had.
  private meets(flight: Flight): void {
    const { body, met } = flight, { gives } = HallThrown;
    if (!flight.strikes) { return; }
    for (const other of this.fight.foes()) {
      const dx = other.at[0] - body.at[0], dy = other.at[1] - body.at[1], near = other.round + body.round;
      if (dx * dx + dy * dy > near * near || met.has(other.fighter.id)) { continue; }
      met.add(other.fighter.id);
      const rest = HallThrown.rest(flight), pace = Math.hypot(...flight.by);
      // One goes on over whoever lies or flies there already.
      if (rest < gives.least || this.has(other)) { continue; }
      // As much by the way it came as by the side it was met on.
      const off = Math.hypot(dx, dy) || 1, to: Place = [flight.by[0] / pace + dx / off, flight.by[1] / pace + dy / off];
      const long = Math.hypot(...to) || 1, way: Place = [to[0] / long, to[1] / long];
      flight.by = [flight.by[0] * flight.keeps, flight.by[1] * flight.keeps];
      flight.strikes--;
      this.fight.touched(body, other);
      this.fight.strikes(other, body.fighter.id, { way, rest: rest * gives.on });
      return;
    }
  }
}
