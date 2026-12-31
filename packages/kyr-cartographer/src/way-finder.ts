import type { Chance } from './chance';
import { Ground } from './ground';
import type { PlanRoom, Point, Side } from './plan-types';
import { PlanWalls } from './plan-walls';
import { WayHeap } from './way-heap';

export interface Found { squares: number[]; over: number[] }
interface Search {
  from: number; to: number; merging: boolean; cost: Float32Array; came: Int32Array; done: Uint8Array; heap: WayHeap;
}

// The corridors, each led through the rock from one room's wall to another's: short, with few turns, clear of every
// other room, and of the other corridors where it can be. Where it cannot, it goes straight over one, as a way does
// over another; and only where even that is not to be had does it run along with one.
export class WayFinder {
  // What a square costs beside the one it is: for a turn; beside its own two rooms, or another; near a corridor, and
  // hard by one; hard by a stair; over one; along with one. And what a door costs hard by another, at a corner from
  // one, off the middle of its wall, where the wall has a corner, where the wall leaves it no room to come in, at the
  // room's head, where something stands, and where that is one of the world's own things.
  private static readonly price = { turn: 1.6, own: 7, other: 14, crowd: 2, hard: 22, stair: 400, over: 30, along: 90,
    door: 400, near: 40, aside: 0.35, corner: 16, bent: 200, head: 3, thing: 60, real: 500 };
  // The number of the way through each square, from 1, and which way it runs there: 1 across, 2 down, 3 neither.
  private readonly used: Int16Array;
  private readonly runs: Uint8Array;
  private readonly crowd: Uint8Array;
  private readonly doors = new Set<number>();
  // The next square on each side of each; and what each costs of itself.
  private readonly next: Int32Array;
  private readonly alone: Float32Array;
  // The squares no corridor may take: a stair cut there. And those of a room something stands on.
  private readonly shut: Uint8Array;
  private furnished: ReadonlySet<number> = new Set();
  private kept: ReadonlySet<number> = new Set();
  // Whether a door on a side of a square opens on the floor with the whole of its width, once that is asked.
  private readonly opens = new Map<number, boolean>();
  private readonly lines = new Map<number, Point[]>();
  private count = 0;
  // stray: how far a corridor wanders of itself.
  constructor(private readonly ground: Ground, private readonly rooms: readonly PlanRoom[],
    chance: Chance, stray: number) {
    const size = ground.width * ground.height;
    this.used = new Int16Array(size); this.runs = new Uint8Array(size); this.crowd = new Uint8Array(size);
    this.shut = new Uint8Array(size);
    this.next = new Int32Array(size * 4).map((_, state) => ground.next(state >> 2, state % 4 as Side));
    this.alone = new Float32Array(size).map((_, s) => stray
      ? 1 + stray * chance.at(ground.x(s) - ground.from[0], ground.y(s) - ground.from[1], 40) : 1);
  }
  isUsed(square: number): boolean {
    return this.used[square] !== 0 || this.crowd[square] !== 0 || this.shut[square] !== 0;
  }
  // A stair's own squares, and those of the room it is come to from.
  close(squares: readonly number[], doors: readonly number[]): void {
    for (const s of squares) {
      this.shut[s] = 1;
      for (const n of this.ground.round(s)) { this.crowd[n] = 1; }
    }
    for (const s of doors) { this.doors.add(s); }
  }
  furnish(squares: readonly number[], kept: readonly number[]): void {
    [this.furnished, this.kept] = [new Set(squares), new Set(kept)];
  }
  private open(square: number): boolean {
    return square >= 0 && (this.ground.room[square] !== 0 || this.used[square] !== 0);
  }
  // How many squares of these ways have something open hard by them that they do not go on to.
  hard(ways: readonly Found[]): number {
    return ways.reduce((n, { squares, over }) => n + squares.slice(1, -1).filter((s, i) => !over.includes(s)
      && Ground.sides.some(d => {
        const by = this.ground.next(s, d);
        return by !== squares[i] && by !== squares[i + 2] && this.open(by) && !over.includes(by);
      })).length, 0);
  }
  // Whether a door on this square would touch another.
  touches(square: number): boolean {
    return this.doors.has(square) || Ground.sides.some(d => this.doors.has(this.next[square * 4 + d]!));
  }
  isDoor(square: number): boolean { return this.doors.has(square); }
  // Between two rooms by their numbers.
  lead(from: number, to: number): Found {
    const squares = this.search(from, to, false) ?? this.search(from, to, true);
    if (!squares) { throw new Error(`No way led from ${this.rooms[from - 1]!.id} to ${this.rooms[to - 1]!.id}`); }
    const over = squares.filter(s => this.used[s]);
    this.keep(squares);
    return { squares, over };
  }
  private keep(squares: readonly number[]): void {
    this.count++;
    this.doors.add(squares[0]!).add(squares.at(-1)!);
    for (let i = 1; i < squares.length - 1; i++) {
      const s = squares[i]!, came = this.ground.side(squares[i - 1]!, s), goes = this.ground.side(s, squares[i + 1]!);
      this.used[s] = this.count;
      this.runs[s] = came === goes ? 1 + came % 2 : 3;
      for (const n of this.ground.round(s)) { this.crowd[n] = 1; }
    }
  }
  private search(from: number, to: number, merging: boolean): number[] | undefined {
    const size = this.used.length * 4, s: Search = { from, to, merging, cost: new Float32Array(size).fill(Infinity),
      came: new Int32Array(size).fill(-1), done: new Uint8Array(size), heap: new WayHeap() };
    for (const square of this.rooms[from - 1]!.squares) {
      for (const side of Ground.sides) {
        const next = this.ground.next(square, side);
        if (next >= 0 && !this.ground.room[next]) { this.go(s, { square: next, side }, this.door(from, square, side)); }
      }
    }
    while (s.heap.size) {
      const state = s.heap.pop();
      // Come to again, and dearer.
      if (s.done[state]) { continue; }
      s.done[state] = 1;
      // Come to by its last step: a state past the end is the room itself.
      if (this.ground.room[state >> 2] === to) { return this.told(s, state); }
      this.on(s, state);
    }
    return undefined;
  }
  private told(s: Search, last: number): number[] {
    const out: number[] = [];
    let first = last;
    for (let state = last; state >= 0; state = s.came[state]!) { out.push(state >> 2); first = state; }
    // And the square of the first room it leaves from.
    out.push(this.ground.next(first >> 2, Ground.back(first % 4 as Side)));
    return out.reverse();
  }
  private on(s: Search, state: number): void {
    const square = state >> 2, side = state % 4 as Side, cost = s.cost[state]!;
    const straight = this.used[square] && !s.merging;
    for (const to of Ground.sides) {
      if (to === Ground.back(side) || (straight && to !== side)) { continue; }
      const next = this.next[square * 4 + to]!, room = this.ground.room[next];
      if (next < 0 || (room && room !== s.to)) { continue; }
      const turn = to === side ? 0 : WayFinder.price.turn + this.hardBy(square, side);
      if (room) { this.arrive(s, { state, square: next, side: to }, cost + turn); continue; }
      this.go(s, { square: next, side: to, state }, cost + turn);
    }
  }
  private arrive(s: Search, at: { state: number; square: number; side: Side }, cost: number): void {
    const key = at.square * 4 + at.side, all = cost + this.door(s.to, at.square, Ground.back(at.side));
    if (all < s.cost[key]!) { s.cost[key] = all; s.came[key] = at.state; s.heap.push(key, all); }
  }
  private go(s: Search, at: { square: number; side: Side; state?: number }, cost: number): void {
    const step = this.step(s, at.square, at.side), key = at.square * 4 + at.side;
    if (cost + step >= s.cost[key]!) { return; }
    s.cost[key] = cost + step;
    s.came[key] = at.state ?? -1;
    s.heap.push(key, cost + step + this.far(at.square, s.to));
  }
  private step(s: Search, square: number, side: Side): number {
    const { price } = WayFinder, beside = this.ground.beside[square]!;
    if (this.shut[square]) { return Infinity; }
    let cost = this.alone[square]!;
    if (beside) { cost += beside === s.from || beside === s.to ? price.own : price.other; }
    if (this.used[square]) {
      const across = this.runs[square] === 2 - side % 2;
      return across ? cost + price.over : s.merging ? cost + price.along : Infinity;
    }
    if (!this.crowd[square]) { return cost; }
    return cost + price.crowd + this.hardBy(square, (side + 1) % 4 as Side)
      + this.hardBy(square, (side + 3) % 4 as Side);
  }
  private hardBy(square: number, side: Side): number {
    const by = this.next[square * 4 + side]!;
    return this.shut[by] ? WayFinder.price.stair : this.used[by] ? WayFinder.price.hard : 0;
  }
  // The least there can still be to go.
  private far(square: number, to: number): number {
    const [x, y, w, h] = this.rooms[to - 1]!.at, i = this.ground.x(square), j = this.ground.y(square);
    return Math.max(x - i, 0, i - x - w + 1) + Math.max(y - j, 0, j - y - h + 1) - 1;
  }
  // What a door costs where it would stand, on a side of a square of a room.
  private door(number: number, square: number, side: Side): number {
    const { price } = WayFinder, { at: [x, y, w, h], head, shape } = this.rooms[number - 1]!;
    const off = side % 2 ? this.ground.x(square) + 0.5 - x - w / 2 : this.ground.y(square) + 0.5 - y - h / 2;
    const near = this.touches(square) ? price.door
      : this.ground.round(square).some(s => this.doors.has(s)) ? price.near : 0;
    const flat = ([1, 3] as const).every(turn => {
      const by = this.ground.next(square, (side + turn) % 4 as Side);
      return this.ground.room[by] === number && this.ground.room[this.ground.next(by, side)] !== number;
    });
    return Math.abs(off) * price.aside + near + (this.enters(number, square, side) ? 0 : price.bent)
      + (flat ? 0 : price.corner)
      + (shape === 'apse' && side === head ? price.head * 3 : 0)
      + (this.kept.has(square) ? price.real : this.furnished.has(square) ? price.thing : 0);
  }
  private enters(number: number, square: number, side: Side): boolean {
    const key = square * 4 + side, known = this.opens.get(key);
    if (known !== undefined) { return known; }
    const line = this.lines.get(number) ?? PlanWalls.line(this.rooms[number - 1]!);
    const at = [this.ground.x(square) + 0.5, this.ground.y(square) + 0.5] as const;
    this.lines.set(number, line);
    const opens = PlanWalls.into(line, at, Ground.back(side), PlanWalls.half) !== undefined;
    this.opens.set(key, opens);
    return opens;
  }
}
