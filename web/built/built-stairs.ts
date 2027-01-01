import type { Point } from 'kyr-cartographer';
import type { Flight } from '../arenas/arena-types';
import type { Faces, How, V } from './built-mesh';
import { BuiltStuffs } from './built-stuffs';

type Of = Omit<How, 'out' | 'stuff'>;

// A stair built up from the floor of one storey to the next, step by step: what is trodden on, the front of each step,
// and the stone at its two sides and behind it.
export class BuiltStairs {
  // How many steps there are to a square.
  private static readonly each = 2.4;
  constructor(private readonly mesh: Faces) {}
  of({ at: [l, t, w, h], up, from, to }: Flight, how: Of): void {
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
