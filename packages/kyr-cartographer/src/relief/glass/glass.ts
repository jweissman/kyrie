import type { Colour } from '../brush';
import type { Point } from '../../plan-types';

// Every colour of glass there is: how much of each light goes through it, of one, as light is and not as a screen
// says it.
export type Hue = 'cobalt' | 'deep' | 'night' | 'azure' | 'sky' | 'ruby' | 'garnet' | 'murrey' | 'gold' | 'amber'
  | 'horn' | 'white' | 'green' | 'leaf' | 'sea';
// One cut of glass: which it is, and so where its leads are; its colour; and how light it is among those of its colour.
export interface Cut { id: number; light: Colour; tone: number }
// What a window shows: the cut at each point of it, from left to right of its middle and up from its sill. The opening
// is one wide.
export interface Cartoon { at(x: number, y: number): Cut }

export class Glass {
  static readonly hues: Record<Hue, Colour> = { cobalt: [0.006, 0.086, 0.4], deep: [0.006, 0.036, 0.2],
    night: [0.006, 0.016, 0.085], azure: [0.04, 0.27, 0.62], sky: [0.22, 0.52, 0.78], ruby: [0.64, 0.012, 0.02],
    garnet: [0.28, 0.006, 0.02], murrey: [0.18, 0.02, 0.14], gold: [0.95, 0.48, 0.05], amber: [0.6, 0.22, 0.02],
    horn: [0.9, 0.78, 0.48], white: [0.84, 0.9, 0.76], green: [0.02, 0.2, 0.08], leaf: [0.12, 0.4, 0.06],
    sea: [0.01, 0.17, 0.24] };
  // A number between nothing and one, the same whenever it is asked for by the same three.
  static hand(a: number, b = 0, c = 0): number {
    let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2146249080);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  // The same, going over smoothly from each whole place to the next.
  static grain(x: number, y: number, which = 0): number {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
    const a = this.hand(i, j, which), b = this.hand(i + 1, j, which);
    const c = this.hand(i, j + 1, which), d = this.hand(i + 1, j + 1, which);
    return (a * (1 - s) + b * s) * (1 - t) + (c * (1 - s) + d * s) * t;
  }
  // A cut of one of a few colours. No two that lie together are of one tone: most are deep, and a few are light.
  static cut(id: number, hues: readonly Hue[], more = 1): Cut {
    const hue = hues[Math.floor(this.hand(id, 7) * hues.length)]!;
    return { id, light: this.hues[hue], tone: Math.exp(1.5 * (this.hand(id, 3) + this.hand(id, 4) - 1) - 0.28) * more };
  }
  // How far a point is from a middle, told along straight edges, so many about it, as glass is broken.
  static facet(x: number, y: number, [edges, turn]: Point): number {
    const t = Math.atan2(y, x) + turn, w = 2 * Math.PI / edges;
    return Math.hypot(x, y) * Math.cos(t - w * Math.round(t / w));
  }
  static holds(points: readonly Point[], x: number, y: number): boolean {
    let within = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const a = points[i]!, b = points[j]!, ax = a[0], ay = a[1], bx = b[0], by = b[1];
      if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) { within = !within; }
    }
    return within;
  }
}
