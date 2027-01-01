import type { Point } from 'kyr-cartographer';
import { ArenaDraws } from '../arena-draws';
import { ArenaGround } from '../arena-ground';
import type { Arena } from '../arena-types';
import { FolkBeside, type Trailed } from './folk-beside';
import { FolkSteps, type Mover } from './folk-steps';
import type { Flight, Landing, Soul, Sort, Spot, Town, Turn } from './folk-types';
import type { Load, Work } from './works';

// Somebody as they are now. floor: where they are, and to: of one on a stair, the floor they go on to, both of which
// have them in sight. gone: how far they have walked. does: what they are at, how long they have been and how long
// they will be yet, in seconds. looks: which way the head is turned, from -1, the left, to 1. pace: how
// fast they are seen to go, 0.5 of it a walk and 1 a run. within: indoors.
export interface Someone extends Mover { soul: Soul; floor: string; to?: string | undefined; at: Point; was: Point; going: Point;
  facing: number; gone: number; before: number; pace: number; does?: { what: Work | 'stands'; since: number; left: number };
  bears?: Load | undefined; looks: number; within: boolean; cart?: Trailed }
interface Going extends Someone { turn: number; spot?: Spot | undefined; way: Point[]; legs: Flight[]; left: number; stuck: number;
  climbs?: { flight: Flight; part: number; lasts: number } | undefined }

// The people of a town, going about their day on all of its floors at once (DR-718), by ticks and by draws, so that the
// same key has the same day. They are told by the town alone: its places, its stairs, and what each of them does.
export class FolkLife {
  static readonly ticks = 30;
  // How fast each goes, in squares a second, and how wide they are.
  private static readonly sorts: Readonly<Record<Sort, readonly [pace: number, wide: number]>> = { man: [1.9, 0.31],
    woman: [1.75, 0.31], child: [3.1, 0.24], guard: [1.6, 0.33], rower: [1, 0.3], dog: [2.2, 0.26], cat: [1.4, 0.18],
    horse: [1.5, 0.6] };
  readonly all: readonly Someone[];
  private readonly some: Going[];
  private readonly steps: Readonly<Record<string, FolkSteps>>;
  private readonly spots: ReadonlyMap<string, Spot>;
  private tick = 0;
  constructor(private readonly town: Town, private readonly grounds: Readonly<Record<string, ArenaGround>>,
    private readonly draws: ArenaDraws) {
    this.steps = Object.fromEntries(Object.entries(grounds).map(([floor, ground]) => [floor, new FolkSteps(ground)]));
    this.spots = new Map(town.spots.map(s => [s.id, s]));
    this.some = [];
    for (const soul of town.souls) { this.some.push(this.born(soul)); }
    this.all = this.some;
  }
  // On those of the arenas that are floors of theirs.
  static of(town: Town, arenas: readonly Arena[]): FolkLife {
    const floors = new Set([...town.spots.map(s => s.floor), ...town.souls.flatMap(s => s.water?.floor ?? [])]);
    return new FolkLife(town, Object.fromEntries(arenas.filter(a => floors.has(a.kind))
      .map(a => [a.kind, new ArenaGround(a)])), new ArenaDraws(`folk ${arenas[0]?.key}`));
  }
  // At the first place of their day that is free, and some of their time there gone by already.
  private born(soul: Soul): Going {
    const [, wide] = FolkLife.sorts[soul.of], spot = this.free(soul.day[0]), leader = this.leader(soul);
    const at = spot?.at ?? soul.water?.line[0] ?? (leader ? FolkBeside.place(leader, soul.of) : [0, 0]);
    const one: Going = { soul, floor: spot?.floor ?? soul.water?.floor ?? leader?.floor ?? '', at, was: at, going: [0, 0], wide, turn: 0,
      facing: spot?.facing ?? 0, gone: 0, before: 0, pace: 0, looks: 0, within: false, way: [], legs: [], left: 0,
        stuck: 0,
        spot };
    if (soul.cart) { one.cart = FolkBeside.cartOf(at, one.facing); }
    if (soul.water) { one.does = { what: 'rows', since: this.draws.of('strokes', soul.id) * 9, left: 1e9 }; }
    else if (spot) { this.begins(one, soul.day[0]!, this.draws.of('woke', soul.id)); }
    return one;
  }
  private leader({ with: id }: Soul): Going | undefined { return id ? this.some.find(s => s.soul.id === id)
    : undefined; }
  // One of the places that nobody is at or on their way to; and where some of them are to talk at, one with somebody
  // there already.
  private free(turn?: Turn): Spot | undefined {
    const had = new Set(this.some.map(s => s.spot?.id)), met = new Set(this.some.map(s => s.spot?.with));
    const open = (turn?.at ?? []).filter(id => !had.has(id)), by = open.filter(id => this.meets(met, id));
    const all = by.length ? by : open, id = all[Math.floor(this.draws.of('place', this.some.length, this.tick) * all.length)];
    return id === undefined ? undefined : this.spots.get(id);
  }
  private meets(met: ReadonlySet<string | undefined>, id: string): boolean {
    const { with: group } = this.spots.get(id) ?? {};
    return !!group && met.has(group);
  }
  // The seats there are on a floor: one under each who sits there that has no step to sit on.
  seats(floor: string): readonly Spot[] { return this.town.spots.filter(s => s.seat && s.floor === floor); }
  // Those on a floor, or on a stair to it or from it, who can be seen there.
  on(floor: string): readonly Someone[] {
    return this.some.filter(s => !s.within && (s.floor === floor || s.to === floor));
  }
  // Where a body that would be at a place on a floor is put by whoever stands there.
  out(floor: string, [x, y]: Point, wide: number): [number, number] {
    const at: [number, number] = [x, y];
    for (const s of this.some) {
      if (s.within || s.climbs || s.floor !== floor) { continue; }
      for (const o of s.cart ? [s, s.cart] : [s]) { FolkLife.off(at, wide, o); }
    }
    return at;
  }
  private static off(at: [number, number], wide: number, o: Mover): void {
    const [dx, dy] = [at[0] - o.at[0], at[1] - o.at[1]], far = Math.hypot(dx, dy), want = wide + o.wide;
    if (far < want && far > 1e-6) { [at[0], at[1]] = [o.at[0] + dx / far * want, o.at[1] + dy / far * want]; }
  }
  // A tick of them all. him: whoever is played, and on which floor.
  next(him?: Mover & { floor: string }): void {
    this.tick++;
    for (const s of this.some) {
      [s.was, s.before] = [s.at, s.gone];
      if (s.soul.water) { this.rows(s, s.soul.water.line); }
      else if (s.climbs) { this.climbs(s); }
      else if (s.soul.with) { this.follows(s, him); }
      else if (s.does) { this.works(s, him); }
      else { this.walks(s, him); }
      const fast = (s.gone - s.before) * FolkLife.ticks, pace = fast > 2.5 ? 1 : Math.min(0.5, fast * 0.4);
      s.pace = fast < 0.05 && s.pace < 0.06 ? 0 : s.pace + (pace - s.pace) * 0.3;
      this.heeds(s, him);
    }
  }
  // Turned to whoever is played, when they come by, for a while, and then to what they were at.
  private heeds(s: Going, him?: Mover & { floor: string }): void {
    const [dx, dy] = him ? [him.at[0] - s.at[0], him.at[1] - s.at[1]] : [0, 0], far = Math.hypot(dx, dy);
    const turn = Math.atan2(dy, dx) - s.facing, off = Math.atan2(Math.sin(turn), Math.cos(turn));
    const sees = him?.floor === s.floor && far < 4.5 && far > 0.1 && Math.abs(off) < 1.9
      && (this.tick / FolkLife.ticks + this.draws.of('heeds', s.soul.id) * 7) % 7 < 4.5;
    s.looks += ((sees ? Math.max(-1, Math.min(1, off / 0.95)) : 0) - s.looks) * 0.12;
  }
  private others(s: Going, him?: Mover & { floor: string }): Mover[] {
    const near = this.some.filter(o => o !== s && !o.within && o.floor === s.floor && !o.climbs);
    const all: Mover[] = [...near, ...near.flatMap(o => o.cart ?? [])];
    // They keep further from whoever is played, and go aside for them.
    return him?.floor === s.floor ? [...all, { ...him, wide: him.wide + 0.28 }] : all;
  }
  // With another: by their side, or after them by the same stairs.
  private follows(s: Going, him?: Mover & { floor: string }): void {
    const by = this.leader(s.soul)!, [pace] = FolkLife.sorts[s.soul.of];
    if (by.floor !== s.floor) {
      if (!s.legs.length) { s.legs = this.legs(s.floor, by.floor) ?? []; this.heads(s); }
      if (s.legs.length) { this.walks(s, him); }
      return;
    }
    const to = FolkBeside.place(by, s.soul.of), far = Math.hypot(to[0] - s.at[0], to[1] - s.at[1]);
    if (far < 0.25) { this.moves(s, [0, 0], him); this.turns(s, by.facing, 0.1); return; }
    // From further off they look for the way, and else go straight.
    if (far > 3 && this.tick % FolkLife.ticks === 0) { s.way = this.grounds[s.floor]!.way(s.at, to); }
    if (far <= 3) { s.way = []; }
    const [x, y] = s.way[0] ?? to, [dx, dy] = [x - s.at[0], y - s.at[1]], long = Math.hypot(dx, dy) || 1;
    if (s.way.length && long < 0.45) { s.way.shift(); }
    const fast = Math.min(pace * 1.3, far * 1.6);
    this.moves(s, [dx / long * fast, dy / long * fast], him);
  }
  private moves(s: Going, wish: Point, him?: Mover & { floor: string }): void {
    const steps = this.steps[s.floor]!, others = this.others(s, him), want = steps.wants(s, wish, others);
    s.going = [s.going[0] + (want[0] - s.going[0]) * 0.22, s.going[1] + (want[1] - s.going[1]) * 0.22];
    const at = this.drawn(s, steps.moves(s, 1 / FolkLife.ticks, others), others), went = Math.hypot(at[0] - s.at[0], at[1] - s.at[1]);
    if (went < 1e-6) { s.going = [s.going[0] * 0.6, s.going[1] * 0.6]; }
    s.at = at;
    s.gone += went;
    if (went * FolkLife.ticks > 0.25) { this.turns(s, Math.atan2(s.going[1], s.going[0]), 0.2); }
  }
  // With a cart nobody goes where that would touch anybody.
  private drawn(s: Going, at: Point, others: readonly Mover[]): Point {
    if (!s.cart) { return at; }
    const next = FolkBeside.drawn(s.cart, at, FolkLife.ticks);
    const on = !FolkBeside.touches(next, others) || FolkBeside.touches(s.cart, others);
    s.cart = on ? next : { ...s.cart, was: s.cart.at, before: s.cart.gone, going: [0, 0] };
    return on ? at : s.at;
  }
  private turns(s: Going, to: number, by: number): void {
    const turn = to - s.facing;
    s.facing += Math.atan2(Math.sin(turn), Math.cos(turn)) * by;
  }
  // At their work until its time is up. Whoever only stands there, or talks, goes out of the way and comes back.
  private works(s: Going, him?: Mover & { floor: string }): void {
    const { does, spot } = s, each = 1 / FolkLife.ticks;
    does!.since += each;
    does!.left -= each;
    if (spot && !s.within) {
      const [dx, dy] = [spot.at[0] - s.at[0], spot.at[1] - s.at[1]], far = Math.hypot(dx, dy);
      if (['stands', 'talks', 'hears', 'looks over'].includes(does!.what)) {
        this.moves(s, far > 0.12 ? [dx / far * 0.9, dy / far * 0.9] : [0, 0], him);
      }
      if (far < 0.3) { this.turns(s, spot.facing, 0.15); }
      does!.what = this.says(spot, does!.what, does!);
    }
    if (does!.left <= 0) { this.leaves(s); }
  }
  // Of those who stand together one talks at a time, and the rest hear it; one alone only stands there.
  private says(spot: Spot, was: Work | 'stands', does: { since: number }): Work | 'stands' {
    if (!spot.with) { return was; }
    const here = this.some.filter(o => o.spot?.with === spot.with && o.does).map(o => o.spot!.id).sort();
    const now = here.length < 2 ? 'stands'
      : here[Math.floor(this.tick / FolkLife.ticks / 5.2) % here.length] === spot.id ? 'talks' : 'hears';
    if (now !== was) { does.since = 0; }
    return now;
  }
  // The next of their day that has a free place they can come to; and if there is none, a little longer where they are.
  private leaves(s: Going): void {
    const { day } = s.soul;
    for (let n = 1; n <= day.length; n++) {
      const turn = day[(s.turn + n) % day.length]!, spot = this.free(turn);
      if (!spot) { continue; }
      const legs = this.legs(s.floor, spot.floor);
      if (!legs) { continue; }
      // Nobody comes out of a door while another is before it.
      if (s.within && this.others(s).some(o => Math.hypot(o.at[0] - s.at[0],
        o.at[1] - s.at[1]) < o.wide + s.wide)) { break; }
      [s.turn, s.spot, s.legs, s.bears, s.within, s.does] = [(s.turn + n) % day.length, spot, legs, turn.bears, false,
        undefined];
      this.heads(s);
      return;
    }
    s.does!.left = 1 + this.draws.of('waits', s.soul.id, this.tick);
  }
  // The stairs from one floor to another, the fewest of them; nothing where there is no way.
  private legs(from: string, to: string): Flight[] | undefined {
    let found: readonly (readonly [string, Flight[]])[] = [[from, []]];
    const been = new Set([from]);
    while (found.length) {
      const there = found.find(([floor]) => floor === to);
      if (there) { return there[1]; }
      const on: [string, Flight[]][] = [];
      for (const [floor, legs] of found) {
        for (const f of this.flights(floor)) {
          if (!been.has(f.to.floor)) { been.add(f.to.floor); on.push([f.to.floor, [...legs, f]]); }
        }
      }
      found = on;
    }
    return undefined;
  }
  private flights(floor: string): Flight[] {
    return this.town.flights.flatMap(({ from, to }) => [{ from, to }, { from: to, to: from }])
      .filter(({ from }) => from.floor === floor);
  }
  // On the way to the next stair, or to the place itself.
  private heads(s: Going): void {
    const to: Point = s.legs[0]?.from.at ?? s.spot?.at ?? s.at;
    s.way = this.grounds[s.floor]!.way(s.at, to);
    if (!s.legs.length) { s.way.push(to); }
    s.stuck = 0;
  }
  private walks(s: Going, him?: Mover & { floor: string }): void {
    const [pace] = FolkLife.sorts[s.soul.of], last = s.way.length < 2, [x, y] = s.way[0] ?? s.at;
    const [dx, dy] = [x - s.at[0], y - s.at[1]], far = Math.hypot(dx, dy);
    if (far < (last ? 0.12 : 0.45)) {
      s.way.shift();
      if (last) { this.comes(s); }
      return;
    }
    const slow = last ? Math.max(0.35, Math.min(1, far / 0.8)) : 1, was = s.gone;
    this.moves(s, [dx / far * pace * slow, dy / far * pace * slow], him);
    s.stuck = (s.gone - was) * FolkLife.ticks < 0.3 ? s.stuck + 1 : Math.max(0, s.stuck - 1);
    // Whoever gets no further for two seconds looks for the way anew, from a little aside of it.
    if (s.stuck > 2 * FolkLife.ticks) { this.round(s); }
  }
  private round(s: Going): void {
    const turn = this.draws.of('round', s.soul.id, this.tick) * 2 * Math.PI, ground = this.grounds[s.floor]!;
    const aside = ground.near([s.at[0] + Math.cos(turn) * 1.6, s.at[1] + Math.sin(turn) * 1.6], 1.5);
    this.heads(s);
    if (aside) { s.way.unshift(aside); }
  }
  // At the foot or the head of a stair, or where they were going.
  private comes(s: Going): void {
    const [flight, ...rest] = s.legs;
    if (flight) {
      const { from, to } = flight, long = Math.hypot(to.at[0] - from.at[0], to.at[1] - from.at[1]);
      s.legs = rest;
      s.to = to.floor;
      s.climbs = { flight, part: 0, lasts: Math.max(0.5, long / (FolkLife.sorts[s.soul.of][0] * 0.8)) };
      return;
    }
    if (s.spot) { this.begins(s, s.soul.day[s.turn]!, 0); }
  }
  private begins(s: Going, { for: [least, most] }: Turn, gone: number): void {
    const { does } = s.spot!, lasts = least + (most - least) * this.draws.of('stays', s.soul.id, this.tick);
    s.within = does === 'enters';
    // What they carry is put down for any work but to stand and talk.
    if (!['stands', 'talks', 'hears'].includes(does)) { s.bears = undefined; }
    s.going = [0, 0];
    s.does = { what: does === 'enters' || does === 'draws up' ? 'stands' : does, since: gone * lasts, left: (1 - gone) * lasts };
  }
  // On a stair they are between its two ends, and nobody is in their way.
  private climbs(s: Going): void {
    const { flight: { from, to }, lasts } = s.climbs!, part = s.climbs!.part += 1 / FolkLife.ticks / lasts;
    const at = FolkLife.along(from, to, Math.min(1, part));
    s.gone += Math.hypot(at[0] - s.at[0], at[1] - s.at[1]);
    this.turns(s, Math.atan2(to.at[1] - from.at[1], to.at[0] - from.at[0]), 0.25);
    s.at = at;
    if (part < 1) { return; }
    // They wait on the last step until there is room.
    s.floor = to.floor;
    if (this.others(s).some(o => Math.hypot(o.at[0] - at[0],
      o.at[1] - at[1]) < o.wide + s.wide)) { s.floor = from.floor; return; }
    [s.climbs, s.to] = [undefined, undefined];
    this.heads(s);
  }
  private static along(from: Landing, to: Landing, part: number): Point {
    return [from.at[0] + (to.at[0] - from.at[0]) * part, from.at[1] + (to.at[1] - from.at[1]) * part];
  }
  // Along the water from one of its places to the next, and round again.
  private rows(s: Going, line: readonly Point[]): void {
    s.does!.since += 1 / FolkLife.ticks;
    const to = line[s.turn % line.length]!, [dx, dy] = [to[0] - s.at[0], to[1] - s.at[1]], far = Math.hypot(dx, dy);
    if (far < 0.8) { s.turn++; return; }
    this.turns(s, Math.atan2(dy, dx), 0.025);
    // It goes on by each stroke, and less between two of them.
    const pace = FolkLife.sorts.rower[0] * (0.8 + 0.35 * Math.sin(s.does!.since / 2.6 * 2 * Math.PI)) / FolkLife.ticks;
    s.at = [s.at[0] + Math.cos(s.facing) * pace, s.at[1] + Math.sin(s.facing) * pace];
    s.gone += pace;
  }
}
