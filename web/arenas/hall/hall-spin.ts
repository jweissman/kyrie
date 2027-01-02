import type { Four } from '../../effects/spells/piece';

// How something round is turned in space that has rolled: a turn told by four numbers, its axis by the first three
// (east, south, up) and how far by the last. It goes round by as much as it has rolled, whichever way it goes, and so
// what is on it goes over the top and under.
export class HallSpin {
  static readonly none: Four = [0, 0, 0, 1];
  // After it has rolled so far further east and south; round: how wide it is, from its middle.
  static rolled([a, b, c, d]: Four, [east, south]: readonly [number, number], round: number): Four {
    const far = Math.hypot(east, south);
    if (!far) { return [a, b, c, d]; }
    const half = far / round / 2, s = Math.sin(half) / far, [x, y, w] = [-south * s, east * s, Math.cos(half)];
    const all = [w * a + x * d + y * c, w * b + y * d - x * c, w * c + x * b - y * a, w * d - x * a - y * b];
    const long = Math.hypot(...all);
    return all.map(n => n / long) as unknown as Four;
  }
  // Where a place upon it is, that was there before it was turned at all.
  static of([x, y, z, w]: Four, [a, b, c]: readonly [number, number, number]): [number, number, number] {
    const [u, v, t] = [y * c - z * b + w * a, z * a - x * c + w * b, x * b - y * a + w * c];
    return [a + 2 * (y * t - z * v), b + 2 * (z * u - x * t), c + 2 * (x * v - y * u)];
  }
}
