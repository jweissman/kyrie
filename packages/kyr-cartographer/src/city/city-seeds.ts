import type { Chance } from '../chance';
import type { Point } from '../plan-types';
import type { CastleGiven, CityBook } from './city-book';
import { Convexes, type Convex } from './convex';
import type { Seed } from './city-cells';

// Where the great things of a city are on its sheet, which the rest is laid about.
export interface CitySeats { castle: Convex; gate: Point; bridges: readonly number[]; market: Point; close: Convex;
  wall: { at: Point; across: number; down: number; turns: readonly number[] } }

// The seeds that a city's cells grow from. A line that is wanted in it, as the street from the castle to its bridge, or
// the wall about the cathedral, is had by setting seeds in pairs, one as far to the one side of that as the other is
// to the other: the cells then meet along it. All else is filled as it comes, closer in the middle than without.
export class CitySeeds {
  private readonly all: Seed[] = [];
  private readonly apart: number[] = [];
  private constructor(private readonly chance: Chance, private readonly seats: CitySeats,
    private readonly bank: number) {}
  static seats(chance: Chance, { land: { river: { half, quay }, walls } }: CityBook, castle: CastleGiven,
    still: number): CitySeats {
    const [west, north, east, south] = castle.ground, bank = half + quay, hand = chance.of('hand') < 0.5 ? -1 : 1;
    const foot = -bank - 172 - 20 * chance.of('foot'), [cut, top] = [90, foot - north - south];
    const castled: Convex = [[still - west + cut, top], [still + east - cut, top], [still + east, top + cut],
      [still + east, foot - cut], [still + east - cut, foot], [still, foot], [still - west + cut, foot], [still - west, foot - cut],
      [still - west, top + cut]];
    const beside = still + hand * (440 + 60 * chance.of('beside')), far = still - hand * (620 + 60 * chance.of('far'));
    const close = Convexes.box([beside - 100, bank + 190 + 50 * chance.of('close'), 200, 150]);
    return { castle: castled, gate: [still, foot], bridges: [still, far], market: [still + hand * 20, bank + 330], close,
      wall: { at: [still - hand * 40, 20], across: walls.across, down: walls.down,
        turns: [0, 1, 2].map(i => chance.of(`turn ${i}`) * 2 * Math.PI) } };
  }
  // How far out a place is, from 0 in the middle of the city to 1 at its wall and more beyond.
  static out({ wall: { at: [x, y], across, down, turns } }: CitySeats, [s, d]: Point): number {
    const [u, v] = [(s - x) / across, (d - y) / down], turn = Math.atan2(v, u);
    const by = 1 + 0.05 * Math.sin(2 * turn + turns[0]!) + 0.035 * Math.sin(3 * turn + turns[1]!)
      + 0.02 * Math.sin(5 * turn + turns[2]!);
    return Math.hypot(u, v) / by;
  }
  static of(chance: Chance, seats: CitySeats, bank: number,
    reach: readonly [number, number, number, number]): Seed[] {
    const seeds = new CitySeeds(chance, seats, bank);
    seeds.about(seats.castle, 27, 'castle', seats.gate); seeds.about(seats.close, 25, 'close');
    seeds.about(CitySeeds.round(seats), 33);
    const { gate: [x, foot], bridges, market: [mx, my] } = seats;
    for (let d = foot + 79; d < -bank; d += 52) { seeds.pair([x, d], 30); }
    seeds.put({ at: [mx, my], of: 'market' }, 46);
    for (const s of bridges) {
      for (const d of [bank + 24, bank + 76, bank + 132, bank + 190]) {
        seeds.pair([s, d], 29);
        if (s !== x) { seeds.pair([s, -d], 29); }
      }
    }
    seeds.filled(reach);
    return seeds.all;
  }
  private put(seed: Seed, apart: number): void {
    const { at: [x, y] } = seed, near = this.all.some(({ at: [u, v] }, i) =>
      Math.hypot(u - x, v - y) < (apart + this.apart[i]!) * 0.82);
    if (near || Math.abs(y) < this.bank + 12) { return; }
    this.all.push(seed); this.apart.push(apart);
  }
  private pair([x, y]: Point, by: number): void { for (const e of [-1, 1]) { this.put({ at: [x + e * by, y] }, by); } }
  // Pairs all the way round an outline, those within being its own if it has a name, and what is further in as well.
  // from: a corner of it that the first of them are as near to on the one side as on the other.
  private about(of: Convex, by: number, name?: string, from?: Point): void {
    for (const [i, a] of of.entries()) {
      const b = of[(i + 1) % of.length]!, long = Math.hypot(b[0] - a[0], b[1] - a[1]), within = from && [a, b]
        .map(p => Math.hypot(p[0] - from[0], p[1] - from[1]) < 1);
      const many = Math.max(1, Math.round(long / (by * 2))), [dx, dy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
      for (let n = 0; n < many; n++) {
        const t = within?.[0] ? by * (2 * n + 1) : within?.[1] ? long - by * (2 * n + 1) : long * (n + 0.5) / many;
        const x = a[0] + dx * t, y = a[1] + dy * t;
        if (Math.abs(y) < this.bank + by * 1.5 || t < 0 || t > long) { continue; }
        for (const e of [1, -1]) {
          const at: Point = [x - dy * by * e, y + dx * by * e];
          if (this.all.some(one => Math.hypot(one.at[0] - at[0], one.at[1] - at[1]) < by * 0.5)) { continue; }
          this.all.push({ at, ...e > 0 && name && { of: name } }); this.apart.push(by);
        }
      }
    }
    if (name) { this.inner(of, by, name); }
  }
  private inner(of: Convex, by: number, name: string): void {
    const inner = Convexes.within(Convexes.named(of), () => by * 2).of, [mx, my] = Convexes.middle(of);
    for (let y = my - 400; y < my + 400; y += by * 2) {
      for (let x = mx - 400; x < mx + 400; x += by * 2) {
        if (inner.length && Convexes.holds(inner, [x, y])) { this.put({ at: [x, y], of: name }, by); }
      }
    }
  }
  // The line of the city's wall.
  private static round(seats: CitySeats, corners = 22): Convex {
    const { wall: { at: [x, y], across, down } } = seats;
    return Array.from({ length: corners }, (_, i): Point => {
      const turn = 2 * Math.PI * (i + 0.5) / corners, [u, v] = [Math.cos(turn) * across, Math.sin(turn) * down];
      const by = 1 / CitySeeds.out(seats, [x + u, y + v]);
      return [x + u * by, y + v * by];
    });
  }
  private filled([l, t, r, b]: readonly [number, number, number, number]): void {
    const { chance, seats } = this;
    for (let n = 0; n < 9000; n++) {
      const at: Point = [l + (r - l) * chance.at(n, 0), t + (b - t) * chance.at(n, 1)], out = CitySeeds.out(seats, at);
      if (Convexes.holds(seats.castle, at) || Convexes.holds(seats.close, at)) { continue; }
      this.put({ at }, out < 1 ? 31 + 9 * out : 40 + 50 * Math.min(1.4, out - 1));
    }
  }
}
