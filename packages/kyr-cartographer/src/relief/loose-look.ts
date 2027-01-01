import { LooseThings } from '../loose';
import type { FloorPlan, PlanFixture, Point } from '../plan-types';
import { PlanSolids } from '../plan-solids';
import { PointedAt } from '../pointed-at';
import { Outline } from '../outline';
import type { Binding } from './thing-brush';
import { Surface } from './surface';
import { Broken } from './broken';
import { Things } from './things';
import { Turned, type Strip } from './turned';

// How a kind of loose thing looks: itself, turned every way; the pieces it comes to when it is broken, each with how
// far across and down it lies, its height and what it weighs; and, where a flame is on it, how bright that is and how
// far it reaches.
export interface Look { strip: Strip; spilled?: Strip; light?: { bright: number; reach: number };
  broken: readonly { strip: Strip; lies: Point; high: number; weight: number;
    from?: readonly [number, number, number]; spill?: true }[] }

export class LooseLook {
  // cold: as in the painting of its floor (Asked).
  static of(plan: FloorPlan, look: PlanFixture,
    { unit = 48, cold = false }: { unit?: number; cold?: boolean } = {}): Look {
    const [, , w, h] = look.at, [x, y, a, b] = PlanSolids.foot(look);
    const turns = look.kind === 'candles' || PlanSolids.is(look.kind) ? 1 : LooseThings.turns;
    // Told from the middle of its foot, which is not always that of the squares it takes.
    const at = [-x - a / 2, -y - b / 2, w, h] as const, lamps: { bright: number; reach: number }[] = [];
    const asked = { unit, turns, reach: this.reach(at), high: PointedAt.high(plan, look) };
    const strip = Turned.strip(asked,
      (on, lies, turn) => {
        for (const { bright, reach } of Things.one({ ...plan, from: [0, 0] }, { ...look, at },
          { on, lies, cold, turn })) {
          lamps.push({ bright, reach });
        }
      });
    const shed: Binding[] = [];
    const spilled = look.kind === 'shelf' && look.laid !== 'crocks' && Turned.strip(asked, (on, lies, turn) => {
      Things.one({ ...plan, from: [0, 0] }, { ...look, at }, { on, lies, cold, turn, shed });
    });
    const pieces = Broken.of(look.kind, shed);
    const all = pieces.reduce((n, p) => n + (p.spill ? 0 : p.foot[0] * p.foot[1] * p.high), 0);
    const heavy = LooseThings.made[look.kind]![1] * w * h * 0.4;
    return { strip, ...spilled && { spilled }, ...lamps[0] && { light: lamps[0] }, broken: pieces.map((piece, i) => {
      const { foot, high, from, spill } = piece;
      const weight = spill ? 1.2 : Math.max(0.2, Math.round(heavy * foot[0] * foot[1] * high / all * 10) / 10);
      return { lies: foot, high, weight, ...spill && { spill },
        ...from && { from: [from[0], from[1], from[2] * Surface.rise] as const },
        strip: Turned.strip({ unit, turns: LooseThings.turns, reach: Math.hypot(...foot) / 2, high: high * 1.15 },
          on => { Broken.paint(piece, on, i); }) };
    }) };
  }
  // Keep the edge of each pose in its own pixels, excluding the separate row of shadows.
  static paths({ wide, rgba, size: [w, h], turns }: Strip): Point[][][] {
    const mask = new Uint8Array(w * h);
    return Array.from({ length: turns }, (_, i) => {
      for (let y = 0; y < h; y++) {
        let p = (y * wide + i * w) * 4 + 3;
        for (let x = 0; x < w; x++, p += 4) { mask[y * w + x] = rgba[p]! >= 128 ? 1 : 0; }
      }
      return Outline.paths(mask, w, 0.85);
    });
  }
  // How far the farthest corner of its squares is from its middle.
  private static reach([x, y, w, h]: readonly [number, number, number, number]): number {
    return Math.hypot(Math.max(-x, x + w), Math.max(-y, y + h));
  }
}
