import type { FloorPlan } from '../plan-types';
import { Arches } from './arches';
import { Brush } from './brush';
import type { Laid } from './cover';
import { Grain } from './grain';
import { OpenSky } from './open-sky';
import { Stones } from './stones';

// The arches over a floor as a picture of their own, clear where there is none: the nearer over the farther, and
// nothing of one where the pier that it stands on is before it.
export class Spanned {
  static over(rgba: Uint8ClampedArray, plan: FloorPlan, laid: Laid & { wide: number; tall: number }): void {
    const { wide, tall, unit, left, top } = laid, spans = plan.shapes?.spans ?? [], { rock } = Stones.of(plan);
    // What stands a little below the picture reaches up into it.
    const more = 8, on = new Brush(wide, tall + more * unit, { unit, left, top });
    Arches.seen(spans, on, rock);
    const grain = unit < 30 ? Grain.of(Math.max(2, unit / 4), 11) : Grain.of(2, 11, 0.55), great = Grain.of(unit * 1.5, 9);
    const [ox, oy] = [left * unit, top * unit];
    const done = new Uint8Array(wide * tall), rows = [...on.surfaces?.entries() ?? []].sort(([a], [b]) => b - a);
    for (const [, row] of rows) {
      for (let i = 0; i < row.length; i += 6) {
        const [x, y] = [row[i]!, row[i + 1]!], s = y * wide + x;
        if (y >= tall || done[s]) { continue; }
        done[s] = 1;
        if (row[i + 5]! < -0.5) { continue; }
        const tone = 0.82 + 0.26 * grain.point(x + ox, y + oy) + 0.12 * great.point(x + ox, y + oy);
        for (let k = 0; k < 3; k++) { rgba[s * 4 + k] = row[i + 2 + k]! * OpenSky.night[k as 0] * tone; }
        rgba[s * 4 + 3] = 255;
      }
    }
  }
}
