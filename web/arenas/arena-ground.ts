import { Reach, Runs, type Point } from 'kyr-cartographer';
import type { Arena } from './arena-types';

// A round on a floor: its middle, and how far it goes from that.
export type Round = readonly [x: number, y: number, far: number];

// The floor of an arena as it is walked on: where a body is stopped, and the way from one place to another. Nothing of
// it is drawn, so that a walk can be gone through again with no page.
export class ArenaGround {
  // How wide a body stands, from its middle, in squares: round, and a little less than its square, so that it goes by
  // whatever a square body fits past.
  static readonly round = 0.42;
  // Ways are looked for on a floor of so many points to a square, a coarser one than is walked on.
  private static readonly coarse = 4;
  // How far on somebody looks for open floor, in squares.
  private static readonly ahead = 1.6;
  private readonly wide: number;
  private readonly tall: number;
  private readonly fine: number;
  private readonly step: Uint8Array;
  // The squares that have anything in them that stops a body: most have not, and need be looked at no closer.
  private readonly some: Uint8Array;
  private readonly reach: Reach;
  private readonly across: number;
  // What else stands on the floor for now: where it puts a body that would be at a place (ArenaLoose).
  else?: (at: [number, number], wide: number) => [number, number];
  // What of that is too heavy to be shoved: the same rounds again while none of it has moved.
  heavy?: () => readonly Round[];
  private hard?: { rounds: readonly Round[]; held: readonly number[] };
  constructor({ wide, tall, fine, step }: Pick<Arena, 'wide' | 'tall' | 'fine'> & { step: readonly number[] }) {
    const by = fine / ArenaGround.coarse, coarse = new Uint8Array(wide * tall * ArenaGround.coarse ** 2);
    [this.wide, this.tall, this.fine] = [wide * fine, tall * fine, fine];
    this.step = Runs.laid(step, this.wide * this.tall);
    this.across = wide * ArenaGround.coarse;
    this.some = new Uint8Array(wide * tall);
    for (const [x, y, end] of this.walled()) {
      const row = Math.floor(y / by) * this.across, line = Math.floor(y / fine) * wide;
      coarse.fill(1, row + Math.floor(x / by), row + Math.floor((end - 1) / by) + 1);
      this.some.fill(1, line + Math.floor(x / fine), line + Math.floor((end - 1) / fine) + 1);
    }
    this.reach = new Reach({ wide: this.across, tall: tall * ArenaGround.coarse, fine: ArenaGround.coarse,
      step: coarse }, 1);
  }
  // All that stops a body, a stretch of a row at a time: from which point, in which row, and to which.
  private *walled(): Generator<readonly [number, number, number]> {
    const { step, wide } = this;
    for (let at = step.indexOf(1); at >= 0;) {
      const y = Math.floor(at / wide), row = y * wide, long = step.subarray(at, row + wide).indexOf(0);
      const end = long < 0 ? row + wide : at + long;
      yield [at - row, y, end - row];
      at = step[end] === 1 ? end : step.indexOf(1, end);
    }
  }
  private stops(i: number, j: number): boolean {
    return i < 0 || j < 0 || i >= this.wide || j >= this.tall || this.step[j * this.wide + i] === 1;
  }
  // Whether what is at a place stops a body.
  stopped([x, y]: Point): boolean { return this.stops(Math.floor(x * this.fine), Math.floor(y * this.fine)); }
  // Where a body stands that would be at a place: put out of whatever stops it, by the shortest way, so that it goes
  // along a wall and round a pillar and never sticks to either.
  // wide: how wide the body is, from its middle.
  stood(at: Point, wide = ArenaGround.round): [number, number] {
    const out = this.off(at, wide);
    return this.else ? this.off(this.else(out, wide), wide) : out;
  }
  // By the floor's own walls alone.
  off([x, y]: Point, wide: number): [number, number] {
    const { fine } = this, round = wide * fine;
    let at: [number, number] = [x * fine, y * fine];
    for (let i = 0; i < 4; i++) {
      const next = this.put(at, round);
      if (!next) { break; }
      at = next;
    }
    return [at[0] / fine, at[1] / fine];
  }
  // Whether there is nothing at all in any square that it is in.
  private free([x, y]: Point, round: number): boolean {
    const { fine, some, wide, tall } = this, across = wide / fine;
    if (x - round < 0 || y - round < 0 || x + round + 1 >= wide || y + round + 1 >= tall) { return false; }
    const last = Math.floor((x + round + 1) / fine), lowest = Math.floor((y + round + 1) / fine);
    for (let j = Math.floor((y - round) / fine); j <= lowest; j++) {
      for (let i = Math.floor((x - round) / fine); i <= last; i++) { if (some[j * across + i]) { return false; } }
    }
    return true;
  }
  // Put out of the point that lies deepest in it, if any does.
  private put([x, y]: Point, round: number): [number, number] | undefined {
    if (this.free([x, y], round)) { return undefined; }
    let deep = 1e-3, to: [number, number] | undefined;
    for (let j = Math.floor(y - round); j <= y + round; j++) {
      for (let i = Math.floor(x - round); i <= x + round; i++) {
        if (!this.stops(i, j)) { continue; }
        const dx = x - Math.max(i, Math.min(i + 1, x)), dy = y - Math.max(j, Math.min(j + 1, y));
        // Most points about it are too far off to be in it, and need be measured no closer.
        if (dx * dx + dy * dy >= round * round) { continue; }
        const far = Math.hypot(dx, dy);
        if (far && round - far > deep) { deep = round - far; to = [x + dx / far * deep, y + dy / far * deep]; }
      }
    }
    return to;
  }
  // Which way round what stands in somebody's way: the least turn from where they are going, to the side told first,
  // past which there is open floor a little further on. Nothing where a wall goes on both ways.
  aside([x, y]: Point, [dx, dy]: Point, side: number): { to: Point; side: number } | undefined {
    for (const turn of [0.5, 0.8, 1.1, 1.35]) {
      for (const by of [side, -side]) {
        const [c, s] = [Math.cos(turn * by), Math.sin(turn * by)], to = [dx * c - dy * s, dx * s + dy * c] as const;
        const there: Point = [x + to[0] * ArenaGround.ahead, y + to[1] * ArenaGround.ahead];
        const [sx, sy] = this.stood(there);
        if (Math.hypot(sx - there[0], sy - there[1]) < 0.02) { return { to: [...to], side: by }; }
      }
    }
    return undefined;
  }
  // Whether something small could go straight from one place to another.
  clear([x, y]: Point, [tx, ty]: Point): boolean {
    const many = Math.ceil(Math.hypot(tx - x, ty - y) * 4);
    for (let i = 1; i < many; i++) {
      const part = i / many;
      if (this.stops(Math.floor((x + (tx - x) * part) * this.fine), Math.floor((y + (ty - y) * part) * this.fine))) {
        return false;
      }
    }
    return true;
  }
  // Places at the foot of whatever stops a body, one to a square, that can be come to from a place.
  walls(from: Point): Point[] {
    const far = this.reach.from(this.near(from) ?? from), out: Point[] = [], { coarse } = ArenaGround;
    for (let y = 0; y < this.tall / this.fine; y++) {
      for (let x = 0; x < this.across / coarse; x++) {
        for (let n = 0; n < coarse * coarse; n++) {
          const at: Point = [x + (n % coarse + 0.5) / coarse, y + (Math.floor(n / coarse) + 0.5) / coarse];
          if (!this.footed(at) || !this.comes(at, far)) { continue; }
          out.push(at);
          break;
        }
      }
    }
    return out;
  }
  // Whether a place is open, with something that stops a body hard by it.
  private footed([x, y]: Point): boolean {
    const [i, j] = [Math.floor(x * this.fine), Math.floor(y * this.fine)], by = Math.ceil(this.fine / 4);
    return !this.stops(i, j) && (this.stops(i - by, j) || this.stops(i + by, j) || this.stops(i, j - by)
      || this.stops(i, j + by));
  }
  // Whether a wall goes along the head of a place, its face to be seen, so wide that there could be a hole in it.
  faced([x, y]: Point): boolean {
    return [-0.9, 0, 0.9].every(dx => [0.7, 1.5].every(up =>
      this.stops(Math.floor((x + dx) * this.fine), Math.floor((y - up) * this.fine))));
  }
  // Whether somebody can come within half a square or so of a place, by how far each point is from where they start.
  private comes([x, y]: Point, far: ArrayLike<number>): boolean {
    for (const [dx, dy] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]] as const) {
      if ((far[this.point([x + dx, y + dy])] ?? -1) >= 0) { return true; }
    }
    return false;
  }
  private point([x, y]: Point): number { return this.reach.point([x, y]); }
  private middle(s: number): [number, number] {
    const { coarse } = ArenaGround;
    return [(s % this.across + 0.5) / coarse, (Math.floor(s / this.across) + 0.5) / coarse];
  }
  // The place nearest one told where a body can stand, no more than so many squares off.
  near(at: Point, far = 4): Point | undefined {
    const { fits } = this.reach, { coarse } = ArenaGround;
    let best: Point | undefined, least = far;
    for (let y = -far * coarse; y <= far * coarse; y++) {
      for (let x = -far * coarse; x <= far * coarse; x++) {
        const s = this.point(at) + y * this.across + x, [mx, my] = this.middle(s);
        const off = Math.hypot(mx - at[0], my - at[1]);
        if (off < least && fits[s]) { [best, least] = [[mx, my], off]; }
      }
    }
    return best;
  }
  // The way from one place to another, corner by corner, the last of them the place itself; nothing where there is
  // none. It goes round whatever is too heavy to be shoved, unless that shuts it, and then up against that.
  way(from: Point, to: Point): Point[] {
    const { fits } = this.reach, held = this.held();
    for (const s of held) { fits[s] = 0; }
    const round = this.found(from, to);
    for (const s of held) { fits[s] = 1; }
    return round.length ? round : this.found(from, to);
  }
  // The points where a body could stand but for what is heavy.
  private held(): readonly number[] {
    const rounds = this.heavy?.() ?? [];
    if (this.hard?.rounds === rounds) { return this.hard.held; }
    const { reach: { fits } } = this, { coarse, round } = ArenaGround, held = new Set<number>();
    for (const [x, y, far] of rounds) {
      const want = far + round, n = Math.ceil(want * coarse) + 1, middle = this.point([x, y]);
      for (let j = -n; j <= n; j++) {
        for (let i = -n; i <= n; i++) {
          const s = middle + j * this.across + i, [mx, my] = this.middle(s);
          if (fits[s] && Math.hypot(mx - x, my - y) < want) { held.add(s); }
        }
      }
    }
    this.hard = { rounds, held: [...held] };
    return this.hard.held;
  }
  private found(from: Point, to: Point): Point[] {
    const start = this.near(from, 2), end = this.near(to);
    if (!start || !end) { return []; }
    const far = this.reach.from(end), steps = [1, -1, this.across, -this.across, 1 + this.across, 1 - this.across,
      this.across - 1, -1 - this.across], line: number[] = [this.point(start)];
    if (far[line[0]!] === -1) { return []; }
    while (far[line.at(-1)!]! > 0) {
      const s = line.at(-1)!;
      line.push(steps.map(n => s + n).filter(n => far[n]! >= 0).reduce((a, b) => far[b]! < far[a]! ? b : a, s));
    }
    return this.drawn([start, ...line.map(s => this.middle(s))]);
  }
  // A line of many steps drawn tight: only the corners that must be gone round.
  private drawn(line: readonly Point[]): Point[] {
    const out: Point[] = [];
    for (let i = 0, j = 1; j < line.length; i = j++) {
      while (this.open(line[i]!, line[j + 1])) { j++; }
      out.push(line[j]!);
    }
    return out;
  }
  // Whether a body goes straight from one place to another.
  private open(a: Point, b?: Point): boolean {
    if (!b) { return false; }
    const { fits } = this.reach, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * ArenaGround.coarse * 2);
    for (let i = 0; i <= n; i++) {
      if (!fits[this.point([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n])]) { return false; }
    }
    return true;
  }
}
