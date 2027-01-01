import type { Glazing } from '../../structure-types';
import type { Colour } from '../brush';
import type { Opening } from './bay';
import { Glass, type Cut } from './glass';
import { Head } from './head';

const honey: Colour = [0.77, 0.38, 0.064], cream: Colour = [0.79, 0.64, 0.32];
const dusk: Colour = [0.009, 0.037, 0.26], dawn: Colour = [0.84, 0.32, 0.18];
const wood: Colour = [0.017, 0.006, 0.003], black: Colour = [0.001, 0.001, 0.003];
const tau = Math.PI * 2;

// The field of a light is one wide. Its repeat belongs to its place along the wall, even as the room turns.
export class Casement {
  private constructor(private readonly kind: Glazing, private readonly repeat: number) {}
  static openings(kind: Glazing, repeat: number): Opening[] {
    const shows = new Casement(kind, repeat);
    switch (kind) {
      case 'astrolabe': return [{ at: 0, sill: 0.38, wide: 1.92, round: true, shows }];
      case 'quarries': return [-1, 1].map(s => ({ at: 0.47 * s, sill: 0.27, wide: 0.79,
        shape: new Head(2.12, true), shows: new Casement(kind, repeat * 2 + (s > 0 ? 1 : 0)) }));
      case 'arbour': return [{ at: 0, sill: 0.22, wide: 1.59, shape: new Head(1.27, true), shows }];
      case 'lattice': return [{ at: 0, sill: 0.19, wide: 1.68, shape: new Head(1.05, false), shows }];
      case 'shutters': return [{ at: 0, sill: 0.56, wide: 1.92, shape: new Head(0.61, false), shows }];
    }
  }
  // The inside of a rebated frame. Its bright fillet catches a line of daylight beside the dark stop.
  rim(depth: number, right: boolean): Colour | undefined {
    if (depth <= 0 || depth > 0.13) { return undefined; }
    const timber = this.kind === 'shutters' || this.kind === 'lattice';
    if (depth < 0.033 || depth > 0.113) { return [36, 26, 25]; }
    if (depth < 0.055) { return [209, 155, 72]; }
    if (timber) { return right ? [105, 57, 31] : [162, 98, 58]; }
    return right ? [125, 109, 94] : [202, 181, 143];
  }
  at(x: number, y: number): Cut { return this[this.kind](x, y); }
  private cut(n: number, light: Colour, much = 1): Cut {
    const id = 100000 + 2000 * this.repeat + n;
    return { id, light, tone: much * (0.8 + 0.4 * Glass.hand(id, 17)) };
  }
  // Paired leaded lights. A bull's eye of spun glass breaks the run of diamond quarries.
  private quarries(x: number, y: number): Cut {
    const u = Math.abs(x), v = y - 1.61, r = Math.hypot(x, v);
    const edge = Math.min(y, 0.5 - Math.hypot(x, Math.max(0, y - 1.62)));
    if (edge < 0.079) { return this.cut(2 + Math.floor(11 * y), [0.47, 0.12, 0.014], 0.75); }
    if (r < 0.316) {
      const t = Math.atan2(v, x) / tau + 0.5, i = Math.floor(t * 12);
      if (r < 0.135) { return this.cut(31, cream, 1.35); }
      if (r < 0.26) { return this.cut(40 + i, i % 2 ? honey : Glass.hues.amber); }
      return this.cut(60 + i, [0.48, 0.16, 0.035], 0.48);
    }
    if (Math.abs(y - 1.2) < 0.027 || Math.abs(y - 0.41) < 0.026) { return this.cut(1, wood); }
    const a = Math.floor((y + x * 1.56) / 0.4), b = Math.floor((y - x * 1.56) / 0.4);
    const n = 180 + 12 * a + b;
    if (u < 0.022 && y < 1.2) { return this.cut(32, wood); }
    return this.cut(n, (a + b) % 2 ? cream : honey, 0.48 + 0.21 * Glass.hand(n, this.repeat));
  }
  // A climbing stem, mirrored from one bay to the next. Each leaf has two faces and a dark midrib.
  private arbour(x: number, y: number): Cut {
    if (this.repeat % 2) { x = -x; }
    const edge = Math.min(y, 0.5 - Math.hypot(x, Math.max(0, y - 0.77)));
    if (edge < 0.044) { return this.cut(3 + Math.floor(y * 13), [0.06, 0.36, 0.23]); }
    if (edge < 0.063) { return this.cut(23, honey); }
    const stem = 0.08 * Math.sin(8 * y);
    if (Math.abs(x - stem) < 0.014) { return this.cut(24, wood); }
    for (let j = 0; j < 7; j++) {
      const z = 0.09 + j * 0.139, s = j % 2 ? -1 : 1, k = 40 + 5 * j;
      const dx = (x - 0.08 * Math.sin(8 * z)) * s, h = y - z;
      const l = dx * 0.82 + h * 0.57, v = h * 0.82 - dx * 0.57 - 0.025 * Math.sin(l * 9);
      const length = j === 6 ? 0.27 : 0.406;
      if (l > 0 && l < length && Math.abs(v) < 0.093 * Math.sin(Math.PI * l / length)) {
        return this.cut(k + (v > 0 ? 1 : 2), v > 0 ? [0.26, 0.61, 0.09] : [0.012, 0.246, 0.09]);
      }
      if (Math.hypot(dx - 0.29, h - 0.055) < 0.043) { return this.cut(k, [0.99, 0.36, 0.075]); }
    }
    const n = Math.floor((y + 0.08 * Math.cos(x * 7)) * 8) * 8 + Math.floor(x * 6);
    return this.cut(120 + n, n % 2 ? [0.05, 0.31, 0.26] : [0.34, 0.63, 0.38], 0.65);
  }
  // A ring graduated in brass. The moon crosses a different meridian in each roundel.
  private astrolabe(x: number, y: number): Cut {
    y -= 0.5;
    const r = Math.hypot(x, y), t = Math.atan2(y, x) / tau + 0.5, sector = Math.floor(t * 12);
    if (r > 0.477 || Math.abs(r - 0.396) < 0.009) { return this.cut(0, honey, 0.65); }
    if (r > 0.396) {
      const tick = Math.floor(t * 48);
      return this.cut(1 + tick, tick % 4 ? Glass.hues.sea : cream, 0.86);
    }
    const a = this.repeat * 0.81 + 0.52, u = x * Math.cos(a) + y * Math.sin(a), v = y * Math.cos(a) - x * Math.sin(a);
    const arc = Math.hypot(u, v * 2.58);
    if (Math.abs(arc - 0.365) < 0.012 || Math.abs(r - 0.266) < 0.007) { return this.cut(54, honey, 0.71); }
    if (r < 0.186 && Math.hypot(x - 0.078, y - 0.054) > 0.164) {
      return this.cut(55 + Math.floor(t * 6), [0.89, 0.91, 0.65]);
    }
    const star = (sector + 0.5) / 12 * tau, orbit = sector % 2 ? 0.317 : 0.222;
    const dx = Math.abs(x + Math.cos(star) * orbit), dy = Math.abs(y + Math.sin(star) * orbit);
    if (Math.max(dx, dy) + 2 * Math.min(dx, dy) < 0.033) { return this.cut(76, Glass.hues.sky, 1.55); }
    return this.cut(100 + sector + (arc < 0.365 ? 20 : 0), r < 0.267 ? dusk : [0.022, 0.2, 0.82]);
  }
  // Thick pierced wood. An eight-point opening at each crossing, with smaller diamonds between them.
  private lattice(x: number, y: number): Cut {
    const u = Math.abs(x), v = Math.abs(y - 0.525);
    if (u > 0.453 || v > 0.48) { return this.cut(1, wood); }
    if (u > 0.438 || v > 0.464) { return this.cut(2, honey); }
    const a = x * 3.4, b = (y - 0.525) * 3.23, i = Math.round(a), j = Math.round(b);
    const dx = Math.abs(a - i), dy = Math.abs(b - j);
    const point = Math.min(Math.max(dx, dy), (dx + dy) * Math.SQRT1_2);
    if (dx * dx + dy * dy < 0.007) { return this.cut(7, honey, 0.56); }
    if (point < 0.288) { return this.cut(20 + i * 4 + j, j > 0 ? cream : dawn, 0.94); }
    if (dx + dy > 0.813) { return this.cut(4, honey); }
    return point < 0.35 ? this.cut(5, [0.062, 0.021, 0.006]) : this.cut(6, wood);
  }
  // A workshop shutter tilted open. The slats cut broad strips from a pale sky.
  private shutters(x: number, y: number): Cut {
    const d = Math.abs(x), strip = Math.floor(y * 8), z = y * 8 - strip;
    if (d > 0.472 || d < 0.028 || y < 0.024 || y > 0.583) { return this.cut(0, black); }
    if (d > 0.425 || d < 0.062) {
      if (Math.hypot(d - 0.448, (z - 0.26) / 8) < 0.013) { return this.cut(3, honey, 0.58); }
      return this.cut(4, wood);
    }
    if (z < 0.51) {
      if (z < 0.12) { return this.cut(0, black); }
      return z < 0.38 ? this.cut(1, [0.064, 0.021, 0.009]) : this.cut(2, [0.19, 0.069, 0.02]);
    }
    return this.cut(12 + strip + (x < 0 ? 0 : 6), strip < 2 ? [0.66, 0.41, 0.29] : [0.29, 0.57, 0.72]);
  }
}
