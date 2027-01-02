import type { Point } from 'kyr-cartographer';
import type { Flight } from '../arenas/arena-types';
import type { Faces, How, V } from './built-mesh';
import { BuiltStuffs } from './built-stuffs';

type Of = Omit<How, 'out' | 'stuff'>;

// A stair built up from the floor of one storey to the next, step by step: what is trodden on, the front of each step,
// the stone at its two sides and behind it, and a low wall on either side that goes up with it, a post at its foot.
export class BuiltStairs {
  // How many steps there are to a square.
  private static readonly each = 2.4;
  // How thick its low walls are, and how high over the steps; and its posts.
  private static readonly rail = { thick: 0.16, over: 0.5 } as const;
  private static readonly post = { thick: 0.27, over: 0.78 } as const;
  constructor(private readonly mesh: Faces) {}
  of(flight: Flight, how: Of): void {
    const { at: [, , w, h], up } = flight, broad = up % 2 ? w : h, { thick } = BuiltStairs.rail;
    // The further from the eye first, where the one is behind the steps.
    if (up % 2 === 0) { this.rail(flight, [0, thick], how); }
    this.steps(flight, how);
    if (up % 2) { this.rail(flight, [0, thick], how); }
    this.rail(flight, [broad - thick, broad], how);
  }
  private rail({ at: [l, t, w, h], up, from, to }: Flight, [near, far]: readonly [number, number], how: Of): void {
    const long = up % 2 ? h : w, { over } = BuiltStairs.rail, { thick, over: high } = BuiltStairs.post;
    const at = (a: number, b: number, z: number): V => [...([[l + a, t + b], [l + b, t + a], [l + w - a, t + b],
      [l + b, t + h - a]] as const)[up], z];
    const slope = (a: number): number => from + (to - from) * a / long, top = (a: number): number => slope(a) + over;
    const lid = { ...how, stuff: BuiltStuffs.of('marble'), out: [0, 0, 1] } as const;
    const side = up % 2 ? [1, 0, 0] as const : [0, 1, 0] as const, stone = BuiltStuffs.of('ashlar');
    for (const [b, out] of [[near, -1], [far, 1]] as const) {
      this.mesh.face([at(0, b, from), at(long, b, slope(long)), at(long, b, top(long)), at(0, b, top(0))],
        [[0, 0], [long, slope(long) - from], [long, top(long) - from], [0, over]],
        { ...how, stuff: stone, out: [side[0] * out, side[1] * out, 0] });
    }
    this.mesh.face([at(0, near, top(0)), at(long, near, top(long)), at(long, far, top(long)), at(0, far, top(0))],
      [[0, 0], [long, 0], [long, far - near], [0, far - near]], lid);
    const middle = (near + far) / 2, [b, c] = [middle - thick / 2, middle + thick / 2];
    const round = [[0, b], [thick, b], [thick, c], [0, c]] as const, head = from + high;
    for (const [i, [a, d]] of round.entries()) {
      const [e, f] = round[(i + 1) % 4]!, way = [[0, -1], [1, 0], [0, 1], [-1, 0]][i]!, [x, y] = at(way[0]!, way[1]!, 0);
      const [ox, oy] = at(0, 0, 0);
      this.mesh.face([at(a, d, from), at(e, f, from), at(e, f, head), at(a, d, head)],
        [[0, 0], [thick, 0], [thick, high], [0, high]], { ...how, stuff: stone, out: [x - ox, y - oy, 0] });
    }
    this.mesh.face(round.map(([a, d]) => at(a, d, head)), round, lid);
  }
  private steps({ at: [l, t, w, h], up, from, to }: Flight, how: Of): void {
    const long = up % 2 ? h : w, many = Math.round(long * BuiltStairs.each), turned = up > 1;
    const steps = Array.from({ length: many }, (_, i) => {
      const a = i / many * long, b = (i + 1) / many * long, high = from + (to - from) * (i + 1) / many;
      const [near, far] = turned ? [long - b, long - a] : [a, b];
      return { high, was: from + (to - from) * i / many, box: up % 2 ? [l, t + near, l + w, t + far] as const
        : [l + near, t, l + far, t + h] as const };
    });
    // The furthest from the eye first, which is the head of one that goes up from the south.
    if (up === 3) { steps.reverse(); }
    if (up === 3) { this.wall([l, t, l + w, t], [from, to], 3, how); }
    for (const { box, high, was } of steps) {
      const [x, y, r, b] = box;
      for (const side of [0, 2, 3, 1] as const) {
        if (side === up) { continue; }
        const front = side === (up + 2) % 4, line = [[r, y, r, b], [x, b, r, b], [x, y, x, b], [x, y, r, y]][side]!;
        this.wall(line, [front ? was : from, high], side, how);
      }
      this.mesh.face([[x, y, high], [r, y, high], [r, b, high], [x, b, high]], [[x, y], [r, y], [r, b], [x, b]],
        { ...how, stuff: BuiltStuffs.of('cobble'), out: [0, 0, 1] });
    }
    if (up !== 3) { this.wall([[l + w, t, l + w, t + h], [l, t + h, l + w, t + h], [l, t, l, t + h]][up]!, [from, to],
      up, how); }
  }
  // Upright, from one place to another, and faced to a side.
  private wall([a, b, c, d]: readonly number[], [low, high]: readonly [number, number], side: number, how: Of): void {
    const out = ([[1, 0], [0, 1], [-1, 0], [0, -1]] as const)[side]!, [p, q]: [Point, Point] = [[a!, b!], [c!, d!]];
    const along = side % 2 ? [a!, c!] as const : [b!, d!] as const;
    this.mesh.face([[...p, low], [...q, low], [...q, high], [...p, high]] as V[], [[along[0], low], [along[1], low],
      [along[1], high], [along[0], high]], { ...how, stuff: BuiltStuffs.of('ashlar'), out: [...out, 0] });
  }
}
