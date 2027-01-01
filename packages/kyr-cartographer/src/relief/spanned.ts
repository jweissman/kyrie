import { Outline } from '../outline';
import type { Box, FloorPlan, Point } from '../plan-types';
import type { StructureSpan } from '../structure-types';
import { Arches } from './arches';
import { Brush } from './brush';
import { Grain } from './grain';
import { OpenSky } from './open-sky';
import { Stones } from './stones';
import { Surface } from './surface';

interface Painted { wide: number; tall: number; rgba: Uint8ClampedArray<ArrayBuffer>; box: Box }

// An arch over a floor as a picture of its own, clear where there is none of it, and where the pier of any stands
// before it.
export class Spanned {
  // How high somebody is who goes under one; and how many points to a square are enough to find its outline by.
  private static readonly body = 1.1;
  private static readonly fine = 8;
  // The nearest last, as they are laid over one another.
  static all({ shapes }: FloorPlan): StructureSpan[] {
    return [...shapes?.spans ?? []].sort((a, b) => Math.max(a.from[1], a.to[1]) - Math.max(b.from[1], b.to[1]));
  }
  static name({ from, to }: StructureSpan): string { return `arch@${from.join()}-${to.join()}`; }
  // As much of the picture as it may take, in whole squares, with some to spare on every side.
  private static about({ from: [x, y], to: [u, v], wide, foot, rise, over, parapet = 0 }: StructureSpan): Box {
    const half = wide / 2 + 0.5, high = (foot + rise + over + parapet + 0.3) * Surface.rise;
    const [l, t] = [Math.floor(Math.min(x, u) - half), Math.floor(Math.min(y, v) - half - high)];
    return [l, t, Math.ceil(Math.max(x, u) + half) - l, Math.ceil(Math.max(y, v) + half) - t];
  }
  // Its box; the outline of it as it is seen; and where somebody is hidden by it, who stands that much lower.
  static outlined(plan: FloorPlan, span: StructureSpan): { box: Box; crown: Point[]; beneath: Point[] } {
    const { fine, body } = this, { wide, tall, rgba, box } = this.picture(plan, span, fine);
    const low = Math.round(body * fine);
    const [on, under] = [new Uint8Array(wide * tall), new Uint8Array(wide * (tall + low))];
    for (let s = 0; s < on.length; s++) {
      if (!rgba[s * 4 + 3]) { continue; }
      on[s] = 1;
      for (let k = 0; k <= low; k++) { under[s + k * wide] = 1; }
    }
    const [crown, beneath] = [on, under].map(of => Outline.of(of, wide, 1).map(([x, y]): Point =>
      [x / fine + box[0], y / fine + box[1]])) as [Point[], Point[]];
    return { box, crown, beneath };
  }
  static picture(plan: FloorPlan, span: StructureSpan, unit: number): Painted {
    const box = this.about(span), [left, top] = box, wide = box[2] * unit, tall = box[3] * unit;
    const on = new Brush(wide, tall, { unit, left, top }), { rock } = Stones.of(plan);
    const near = this.all(plan).filter(({ from, to }) => [from, to].some(([x, y]) => x > left - 2 && y > top - 2
      && x < left + box[2] + 2 && y < top + box[3] + 2));
    Arches.seen(near, span, on, rock);
    return { wide, tall, rgba: this.laid(on), box };
  }
  private static laid({ wide, tall, from: { unit, left, top }, surfaces }: Brush): Uint8ClampedArray<ArrayBuffer> {
    const grain = unit < 30 ? Grain.of(Math.max(2, unit / 4), 11) : Grain.of(2, 11, 0.55);
    const great = Grain.of(unit * 1.5, 9), [ox, oy] = [left * unit, top * unit];
    const rgba = new Uint8ClampedArray(wide * tall * 4), done = new Uint8Array(wide * tall);
    for (const [, row] of [...surfaces?.entries() ?? []].sort(([a], [b]) => b - a)) {
      for (let i = 0; i < row.length; i += 6) {
        const [x, y] = [row[i]!, row[i + 1]!], s = y * wide + x;
        if (done[s]) { continue; }
        done[s] = 1;
        // What a pier hides is left clear; and a window shines of itself.
        const shines = row[i + 5]! < -0.5;
        if (shines && row[i + 2]! < 1) { continue; }
        const tone = 0.82 + 0.26 * grain.point(x + ox, y + oy) + 0.12 * great.point(x + ox, y + oy);
        for (let k = 0; k < 3; k++) {
          rgba[s * 4 + k] = row[i + 2 + k]! * (shines ? 1 : OpenSky.night[k as 0] * tone);
        }
        rgba[s * 4 + 3] = 255;
      }
    }
    return rgba;
  }
}
