import { Shade } from './shade';
import type { PlanWindow } from '../plan-types';
import type { Colour } from './brush';
import type { Sheet } from './sheet';

type Pattern = NonNullable<PlanWindow['tracery']>;
type Beam = { glass: Pattern; cx: number; cy: number; back: boolean; width: number;
  range: number; squares: Set<number> };

// One drawing in the glass and in the light it throws. Negative is masonry, zero the lead cames.
// Coordinates run across the opening from left to right and upwards from the sill.
export class Tracery {
  // Lead, lapis, ruby, gold, malachite, amethyst, pearl, sky, wine, amber, midnight, jade and rose.
  static readonly colours: readonly Colour[] = [[25, 20, 39], [37, 77, 192], [193, 29, 65], [238, 165, 49],
    [28, 157, 143], [107, 52, 169], [255, 238, 165], [74, 175, 235], [117, 20, 63], [245, 98, 24],
    [24, 39, 111], [83, 212, 169], [232, 81, 129]];
  static pane(kind: Pattern, u: number, v: number, fine = false): number {
    if (u < 0 || u > 1 || v < 0 || v > 1) { return -1; }
    return kind === 'rose' ? this.rose((u - 0.5) / 0.44, (v - 0.5) / 0.44, fine) : this.lancets(u, v, fine);
  }
  private static rose(x: number, y: number, fine: boolean): number {
    const r = Math.hypot(x, y);
    if (r > 1) { return -1; }
    const t = Math.atan2(y, x) * 6 / Math.PI + 12, ray = Math.round(t), off = Math.abs(t - ray);
    if (r < 0.18) {
      if (r > 0.15) { return 3; }
      if (r < 0.067) { return 6; }
      return r < 0.144 - off * 0.13 ? 3 : 2;
    }
    if (r < 0.211 || Math.abs(r - 0.71) < 0.019) { return 0; }
    if (r > 0.94) { return fine && off < 0.07 ? 6 : 3; }
    if (r > 0.71) {
      const a = Math.abs(off - 0.25);
      if (a > 0.211 || r > 0.923) { return 0; }
      const jewel = (a / 0.19) ** 2 + ((r - 0.825) / 0.089) ** 2;
      if (jewel < 0.3) { return off < 0.25 ? 7 : 6; }
      if (fine && jewel < 0.56) { return 0; }
      return off < 0.25 ? 1 : ray % 2 ? 4 : 2;
    }
    const petal = ((r - 0.455) / 0.246) ** 2 + (off / 0.46) ** 2;
    if (petal > 1) {
      if (off > 0.46 || petal < 1.19) { return 0; }
      return r > 0.59 && off > 0.33 ? 4 : 5;
    }
    if (petal > 0.81) { return ray % 2 ? 9 : 7; }
    const bud = Math.abs(r - 0.45) / 0.17 + off / 0.29;
    if (bud < 0.77) { return bud < 0.36 ? 6 : ray % 2 ? 3 : 11; }
    if (bud < 1 || fine && (off < 0.027 || Math.abs(r - 0.45) < 0.008)) { return 0; }
    return ray % 2 ? r > 0.45 ? 2 : 8 : r > 0.45 ? 1 : 10;
  }
  private static lancets(u: number, v: number, fine: boolean): number {
    const i = Math.min(2, Math.floor(u * 3)), signed = (u * 3 - i - 0.5) * 2, x = Math.abs(signed);
    const y = v / (i === 1 ? 1 : 0.8), edge = x + Math.max(0, y - 0.67) ** 1.6 * 5.8;
    if (edge > 0.87 || y < 0.02) { return -1; }
    if (edge > 0.72 || y < 0.059) {
      if (fine && edge > 0.75 && edge < 0.84) { return y * 24 % 1 < 0.25 ? 6 : i === 1 ? 2 : 1; }
      return 3;
    }
    if (edge > 0.675 || y < 0.072) { return 0; }
    const dy = (y - 0.55) * (i === 1 ? 5.5 : 4.5), r = Math.hypot(x, dy);
    if (r < 0.566) { return this.sky(i, signed, dy, r); }
    if (r < 0.607) { return 0; }
    if (r < 0.68) { return fine && Math.cos(20 * Math.atan2(dy, x)) > 0.5 ? 6 : 3; }
    if (r < 0.725) { return 0; }
    if (y > 0.69) {
      const jewel = Math.abs(y - 0.805) * 5 + x;
      if (jewel < 0.24) { return 6; }
      if (jewel < 0.31 || Math.abs(y - 0.77) < 0.009) { return 0; }
      return jewel < 0.55 ? 4 : i === 1 ? 1 : 2;
    }
    return this.garden(i, x, y, fine);
  }
  // The moon, the sun and a star. Each is a cut of light in a different field of glass.
  private static sky(i: number, x: number, y: number, r: number): number {
    const t = Math.atan2(y, x);
    if (i === 0) {
      if (r < 0.405 && Math.hypot(x - 0.16, y - 0.09) > 0.345) { return 6; }
      if (Math.abs(x - 0.23) + Math.abs(y + 0.11) < 0.092) { return 7; }
      return r > 0.46 ? 1 : 10;
    }
    if (i === 1) {
      if (r < 0.217) { return 6; }
      if (r < 0.272) { return 9; }
      if (r < 0.38 + 0.125 * Math.cos(t * 12)) { return 3; }
      return r > 0.5 ? 8 : 2;
    }
    const star = Math.abs(x) + Math.abs(y);
    if (star < 0.23 + 0.29 * Math.cos(t * 4) ** 4) { return r < 0.14 ? 3 : 6; }
    return r > 0.44 ? 4 : 10;
  }
  private static garden(i: number, x: number, y: number, fine: boolean): number {
    const v = y * 8, wave = Math.abs(v % 1 - 0.5) * 2, cell = wave + x * 1.43;
    if (Math.abs(cell - 0.97) < 0.105 || fine && wave > 0.94) { return 0; }
    if (cell < 0.27) { return 6; }
    if (cell < 0.49) { return i === 1 ? 3 : 7; }
    if (cell < 0.86) { return i === 1 ? 1 : i ? 8 : 2; }
    return y < 0.27 ? (v % 1 < 0.5 ? 4 : 11) : i === 1 ? 5 : 10;
  }
  private readonly beams: Beam[] = [];
  constructor(private readonly sheet: Sheet) {
    const { plan, from, unit } = sheet, rooms = new Map<string, Set<number>>();
    for (const { room, at, wide, side, tracery } of plan.shapes?.windows ?? []) {
      if (!tracery || side < 2) { continue; }
      if (!rooms.has(room)) { rooms.set(room, new Set(plan.rooms.find(r => r.id === room)?.squares)); }
      const range = (tracery === 'rose' ? 6.6 : 5.6) * unit;
      this.beams.push({ glass: tracery, cx: (at[0] - from.left) * unit, cy: (at[1] - from.top) * unit,
        back: side === 3, width: wide * unit, range, squares: rooms.get(room)! });
    }
  }
  // The ray through a point of the floor came from the back wall or the left wall.
  // Trace it back to the glass, using the same slope for both. The other two walls admit no direct light.
  cast(row: number, lit: Float32Array): void {
    const { unit, wide } = this.sheet, slope = Shade.aside;
    for (const { glass, cx, cy, back, width, range, squares } of this.beams) {
      const y = row + 0.5 - cy, half = width / 2;
      if (back ? y < 0 || y > range : y < -half || y > range + half) { continue; }
      const first = Math.max(0, Math.floor(cx + (back ? y * slope - half : 0)));
      const end = Math.min(wide, Math.ceil(cx + (back ? y * slope + half : range * slope)));
      for (let i = first; i < end; i++) {
        const x = i + 0.5 - cx, far = back ? y : x / slope, v = far / range;
        if (v < 0.04 || v > 1) { continue; }
        const u = 0.5 + (back ? x - far * slope : y - far) / width;
        if (u < 0 || u > 1 || !squares.has(this.sheet.square(Math.floor(i / unit), Math.floor(row / unit)))) {
          continue;
        }
        this.wash(glass, lit, i * 3, [u, (v - 0.04) / 0.96]);
      }
    }
  }
  private wash(glass: Pattern, lit: Float32Array, i: number, [u, v]: [number, number]): void {
    let r = 0, g = 0, b = 0, n = 0;
    // Edges soften with distance from the lead. Keep the centre sample through the narrow petals.
    const blur = 0.006 + v * 0.009;
    for (let j = 0; j < 5; j++) {
      const k = j === 4 ? Tracery.pane(glass, u, v)
        : Tracery.pane(glass, u + (j % 2 ? blur : -blur), v + (j < 2 ? blur : -blur));
      if (k <= 0) { continue; }
      const colour = Tracery.colours[k]!;
      r += colour[0]; g += colour[1]; b += colour[2]; n++;
    }
    const f = (1 - 0.5 * v) * 0.15, left = 1 - f * n;
    lit[i] = lit[i]! * left + r * f / 145;
    lit[i + 1] = lit[i + 1]! * left + g * f / 145;
    lit[i + 2] = lit[i + 2]! * left + b * f / 145;
  }
}
