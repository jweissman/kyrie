import type { Effect, Point } from './effect-types';
import { EffectMoments } from './moments';

// Somebody who was struck: a name for the blow; where they are on the floor, and how high it met them; which way it
// went; how large they are, in squares across; and how long since, in seconds. lies: of dust that is on the floor, how
// far back it is told to be, so that whoever stands within so far of it is seen before it.
export interface Struck { key: string; at: Point; up: number; way: Point; wide: number; since: number; lies?: number }

// What is seen of a blow that lands, beside how whoever it met takes it (Body.hurt): dust beaten out of a coat, and
// never blood (DR-589). Dust gives no light, so a hundred blows at once cost only themselves.
export class BlowMarks {
  // How far the dust goes, for each square that they are wide.
  private static readonly far = 1.05;
  // How far it is carried on, in the same; and by how much it is behind them, so that they are seen before it.
  private static readonly carried = 0.7;
  private static readonly behind = 0.08;
  // None once it is over.
  static puff({ key, at: [x, y], up, way: [dx, dy], wide, since, lies }: Struck): Effect | undefined {
    const { far, carried, behind: own } = this, behind = lies ?? own, on = wide * carried * (1 - Math.exp(-5 * since));
    const at: Point = [x + dx * on, y + Math.min(0, dy * on) - behind], high = up - behind - Math.max(0, dy * on);
    return EffectMoments.at({ key: `${key}/dust`, at, high, substance: 'dust', shape: 'ball', size: wide * far },
      since, at, ['puffs']);
  }
}
