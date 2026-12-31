import { EffectPlan } from './effect-plan';
import type { Box, Effect, Point } from './effect-types';
import { EffectMoments } from './moments';
import { shapes } from './shapes';
import { substances } from './substances';

// Every substance in every shape, laid out on a floor: what the lookbook shows, and a new line is in it at once. Each
// is as large as its place lets it be, and either only burns, or goes through all its moments again and again.
export class EffectSheet {
  // A place's width and height, in squares; how long one round of the moments is given, and how far one goes.
  static readonly place: Point = [5, 4];
  private static readonly round = 7;
  static readonly rows = Object.keys(substances);
  static readonly columns = Object.keys(shapes);
  static at(seconds: number, moving: boolean): Effect[] {
    const all = EffectSheet.rows.flatMap((s, row) => EffectSheet.columns
      .map((c, column) => EffectSheet.one(s, c, [column, row])));
    if (!moving) { return all; }
    const since = seconds % EffectSheet.round;
    return all.map(e => ({ ...e, at: [e.at[0] - 0.9, e.at[1]] as const, size: e.size * 0.6 }))
      .flatMap((e, i) => EffectMoments.at(e, since, all[i]!.at) ?? []);
  }
  private static one(substance: string, shape: string, [column, row]: Point): Effect {
    const effect: Effect = { key: `${substance}/${shape}`, at: [0, 0], substance, shape, size: 1 };
    const [wide, tall] = EffectSheet.place, [l, t, r, b]: Box = EffectPlan.reach(effect);
    const size = Math.min(0.62, wide * 0.9 / (r - l), tall * 0.95 / (b - t));
    const at: Point = [(column + 0.5) * wide - (l + r) / 2 * size, (row + 0.5) * tall - (t + b) / 2 * size];
    return { ...effect, size, at };
  }
}
