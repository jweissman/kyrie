import type { Point } from 'kyr-cartographer';
import type { ArenaGround, Round } from '../arena-ground';
import { FolkGait } from './folk-gait';
import type { Barrow, Hand } from './folk-hand';
import { FolkSteps, type Mover } from './folk-steps';
import type { Flight, Stand } from './folk-types';

export type Him = Mover & { floor: string };

// How the people of a town come from one place to another, on all of its floors at once and by its stairs (DR-718):
// round whatever stands there, aside for whoever comes, and never through anybody.
export class FolkWalks {
  static readonly ticks = 30;
  static readonly wide = 0.31;
  // How far before whoever pushes it a cart is, and how wide that is taken to be.
  static readonly pushed = 1.14;
  static readonly cart = 0.5;
  private static readonly paces = { bare: 1.05, laden: 0.9, cart: 0.78 } as const;
  private readonly steps: Readonly<Record<string, FolkSteps>>;
  private readonly still: Readonly<Record<string, readonly Mover[]>>;
  // stands: what stands on each floor and is gone round.
  constructor(private readonly grounds: Readonly<Record<string, ArenaGround>>,
    private readonly flights: readonly Flight[], stands: readonly { floor: string; at: Point; wide: number }[],
    private readonly some: readonly Hand[], private readonly barrows: readonly Barrow[]) {
    this.steps = Object.fromEntries(Object.entries(grounds).map(([floor, ground]) => [floor, new FolkSteps(ground)]));
    this.still = Object.fromEntries(Object.keys(grounds).map(floor => [floor, stands.filter(s => s.floor === floor)
      .map(({ at, wide }): Mover => ({ at, wide, going: [0, 0] }))]));
    for (const [floor, ground] of Object.entries(grounds)) {
      const rounds = this.still[floor]!.map(({ at: [x, y], wide }): Round => [x, y, wide]);
      ground.heavy = () => rounds;
    }
  }
  // All that stands or goes about somebody, on their floor.
  others(s: Hand, him?: Him): Mover[] {
    const near = this.some.filter(o => o !== s && !o.within && o.floor === s.floor && !o.climbs);
    const all: Mover[] = [...near, ...this.still[s.floor]!,
      ...this.barrows.filter(b => b.by !== s && b.floor === s.floor && !b.by?.within)];
    // They keep further from whoever is played, and go aside for them.
    return him?.floor === s.floor ? [...all, { ...him, wide: him.wide + 0.28 }] : all;
  }
  // A tick of the way to a place. Whether they have come there, and face as they should.
  goes(s: Hand, to: Stand, him?: Him): boolean {
    if (s.climbs) { this.climbs(s, him); return false; }
    if (s.aim !== to) { [s.aim, s.stuck, s.way] = [to, 0, []]; }
    const leg = s.floor === to.floor ? undefined : this.leg(s.floor, to.floor), aim = leg ? leg.from.at : to.at;
    const far = Math.hypot(aim[0] - s.at[0], aim[1] - s.at[1]);
    // Where somebody else has the place, as near as they can come will do.
    if (far < 0.14 || far < 1 && s.stuck > 1.5 * FolkWalks.ticks) { return this.there(s, to, leg); }
    if (!s.way.length) { s.way = [...this.grounds[s.floor]!.way(s.at, aim), aim]; }
    const last = s.way.length < 2, [x, y] = s.way[0]!, dx = x - s.at[0], dy = y - s.at[1];
    const long = Math.hypot(dx, dy) || 1;
    if (!last && long < 0.45) { s.way.shift(); return false; }
    const pace = this.pace(s) * (last ? Math.max(0.35, Math.min(1, long / 0.7)) : 1), was = s.gone;
    this.moves(s, [dx / long * pace, dy / long * pace], { him });
    const on = (s.gone - was) * FolkWalks.ticks > 0.25 || Math.abs(s.spin) > 0.5;
    s.stuck = on ? Math.max(0, s.stuck - 2) : s.stuck + 1;
    // Whoever gets no further for two seconds looks for the way anew, from a little aside of it.
    if (s.stuck > 2 * FolkWalks.ticks) { this.round(s, aim); }
    return false;
  }
  private pace({ bears }: Hand): number {
    const { bare, laden, cart } = FolkWalks.paces;
    return bears === 'cart' ? cart : bears ? laden : bare;
  }
  private there(s: Hand, to: Stand, leg?: Flight): boolean {
    if (leg) {
      const { from, to: end } = leg, long = Math.hypot(end.at[0] - from.at[0], end.at[1] - from.at[1]);
      [s.to, s.way, s.climbs] = [end.floor, [], { flight: leg, part: 0,
        lasts: Math.max(0.8, long / (this.pace(s) * 0.7)) }];
      return false;
    }
    this.stays(s, to.facing);
    return Math.abs(FolkGait.off(s, to.facing)) < 0.12;
  }
  private round(s: Hand, aim: Point): void {
    const turn = s.gone * 7.3 % 6.283, ground = this.grounds[s.floor]!;
    const aside = ground.near([s.at[0] + Math.cos(turn) * 1.4, s.at[1] + Math.sin(turn) * 1.4], 1.5);
    [s.way, s.stuck] = [[...aside ? [aside] : [], ...ground.way(aside ?? s.at, aim), aim], 0];
  }
  // At a stand, turned as they should be.
  stays(s: Hand, facing?: number): void {
    FolkGait.heads(s, [0, 0], FolkWalks.ticks, facing);
    FolkGait.went(s, 0, FolkWalks.ticks);
    this.pushes(s);
  }
  // Standing at a place with nothing in hand, and out of the way of whoever comes, and back again.
  yields(s: Hand, { at: [x, y], facing }: Stand, him?: Him): void {
    const [dx, dy] = [x - s.at[0], y - s.at[1]], far = Math.hypot(dx, dy);
    this.moves(s, far > 0.16 ? [dx / far * 0.7, dy / far * 0.7] : [0, 0], { him, facing });
  }
  private moves(s: Hand, wish: Point, { him, facing }: { him?: Him | undefined; facing?: number }): void {
    const steps = this.steps[s.floor]!, others = this.others(s, him), { ticks } = FolkWalks;
    FolkGait.heads(s, steps.wants(s, wish, others), ticks, facing);
    const at = steps.moves(s, 1 / ticks, others), went = Math.hypot(at[0] - s.at[0], at[1] - s.at[1]);
    if (went < 1e-6) { s.going = [s.going[0] * 0.6, s.going[1] * 0.6]; }
    s.at = at;
    FolkGait.went(s, went, ticks);
    this.pushes(s);
  }
  // Their cart before them.
  private pushes({ barrow, at: [x, y], facing, floor, going, gone }: Hand): void {
    if (!barrow) { return; }
    const { pushed } = FolkWalks;
    Object.assign(barrow, { at: [x + Math.cos(facing) * pushed, y + Math.sin(facing) * pushed], facing, floor, going,
      gone });
  }
  // The first stair of the way from one floor to another that has the fewest of them.
  private leg(from: string, to: string): Flight | undefined {
    let found: (readonly [floor: string, first: Flight | undefined])[] = [[from, undefined]];
    const been = new Set([from]);
    while (found.length) {
      const on: typeof found = [];
      for (const [floor, first] of found) {
        for (const f of this.from(floor)) {
          if (been.has(f.to.floor)) { continue; }
          if (f.to.floor === to) { return first ?? f; }
          been.add(f.to.floor);
          on.push([f.to.floor, first ?? f]);
        }
      }
      found = on;
    }
    throw new Error(`there is no way from ${from} to ${to}`);
  }
  private from(floor: string): Flight[] {
    return this.flights.flatMap(({ from, to, rises }) => [{ from, to, rises }, { from: to, to: from, rises: -rises }])
      .filter(({ from }) => from.floor === floor);
  }
  // On a stair they are between its two ends, and nobody is in their way; on the last step they wait for room.
  private climbs(s: Hand, him?: Him): void {
    const { climbs } = s, { flight: { from, to, rises }, lasts } = climbs!;
    const [dx, dy] = [to.at[0] - from.at[0], to.at[1] - from.at[1]], long = Math.hypot(dx, dy);
    const part = climbs!.part = Math.min(1, climbs!.part + 1 / FolkWalks.ticks / lasts);
    s.at = [from.at[0] + dx * part, from.at[1] + dy * part];
    s.facing += FolkGait.off(s, Math.atan2(dy, dx)) * 0.2;
    [s.up, s.spin] = [rises * part, 0];
    FolkGait.went(s, part < 1 ? long / lasts / FolkWalks.ticks : 0, FolkWalks.ticks);
    if (part < 1) { return; }
    const was = s.floor;
    s.floor = to.floor;
    if (this.others(s, him).some(o => Math.hypot(o.at[0] - s.at[0], o.at[1] - s.at[1]) < o.wide + s.wide)) {
      s.floor = was;
      return;
    }
    [s.climbs, s.to, s.up, s.rose] = [undefined, undefined, 0, s.rose - rises];
  }
}
