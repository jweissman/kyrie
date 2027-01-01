import type { FootPose } from './joints';
import { Lofts } from './lofts';

// A moment of a foot that is off the floor: when, of the whole double step; how far before the hips, how high, and its
// toe.
export type Step = readonly [when: number, ahead: number, up: number, toe: number];
// What a foot does on the floor: how far a double step brings them, where it comes down before the hips and with its
// toe how far up, for how much of the step it is down, from when of it the heel comes up, and how far by the end.
export interface Tread { goes: number; down: number; lands: number; on: number; heel: number; lifts: number }

// A foot by where it is set: while it is on the floor it stays on its one place, from the heel to the toe, and the body
// goes over it (DR-720).
export class Treads {
  // The sole from the ankle: its heel, and the ball of the foot, which it turns on, and how far over it the ankle is.
  private static readonly sole = { heel: -5, ball: 8, high: 6 } as const;
  // For how long it comes down from the heel on to the whole of it, of a double step.
  private static readonly soft = 0.08;
  // swings: where it is from when it leaves the floor until it comes down again, the first and last of them left out.
  static foot({ goes, down, lands, on, heel, lifts }: Tread, swings: readonly Step[], part: number): FootPose {
    const at = (part % 1 + 1) % 1, last = this.up(lifts), { soft } = this;
    if (at < on) {
      const t = Math.max(0, (at - heel) / (on - heel)), by = lifts * t * t, { ahead, up } = this.up(by);
      if (at >= heel) { return { ahead: down - goes * at + ahead, up, toe: -by }; }
      return this.rolls(down - goes * at, lands * Math.max(0, 1 - at / Math.min(soft, heel)) ** 1.5);
    }
    const steps: Step[] = [[on, this.leaves({ goes, down, on, lifts }), last.up, -lifts], ...swings,
      [1, down, this.rolls(down, lands).up, lands]];
    return this.swung(steps, at);
  }
  // Where it is before the hips as it leaves the floor.
  static leaves({ goes, down, on, lifts }: Pick<Tread, 'goes' | 'down' | 'on' | 'lifts'>): number {
    return down - goes * on + this.up(lifts).ahead;
  }
  private static swung(steps: readonly Step[], at: number): FootPose {
    const most = steps.length - 1, i = Math.min(most - 1, steps.findLastIndex(s => s[0] <= at));
    const t = (at - steps[i]![0]) / (steps[i + 1]![0] - steps[i]![0]);
    const four = [i - 1, i, i + 1, i + 2].map(n => steps[Math.max(0, Math.min(most, n))]!);
    const [ahead, up, toe] = [1, 2, 3].map(k => Lofts.curve(four.map(s => s[k]!), t)) as [number, number, number];
    return { ahead, up: Math.max(0, up), toe };
  }
  // On the heel, the toe so far up.
  private static rolls(ahead: number, toe: number): FootPose {
    const { heel, high } = this.sole, { cos, sin } = Math;
    return { ahead, up: Math.max(0, high * cos(toe) - heel * sin(toe) - high), toe };
  }
  // On the ball of the foot, the heel so far up: how far the ankle has gone on and up by that.
  private static up(by: number): { ahead: number; up: number } {
    const { ball, high } = this.sole, { cos, sin } = Math;
    return { ahead: ball - ball * cos(by) + high * sin(by), up: ball * sin(by) + high * cos(by) - high };
  }
}
