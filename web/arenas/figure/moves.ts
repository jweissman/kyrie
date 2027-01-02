import type { ArmPose, FootPose, Pose } from './joints';
import { Treads, type Step, type Tread } from './treads';

export type Move = 'stand' | 'walk' | 'run';

// The movements of a body, each told by its moments as angles and as where the feet are, and smooth between them.
export class Moves {
  static readonly all: readonly Move[] = ['stand', 'walk', 'run'];
  // How many moments of each are drawn and kept; how long one goes about, in seconds; and how far over the floor it
  // goes meanwhile, in squares, which is as whoever walks an arena does (ArenaGait).
  static readonly moments: Readonly<Record<Move, number>> = { stand: 8, walk: 24, run: 24 };
  static readonly lasts: Readonly<Record<Move, number>> = { stand: 4.2, walk: 0.57, run: 0.4625 };
  static readonly goes: Readonly<Record<Move, number>> = { stand: 0, walk: 1.15, run: 3.7 };
  // A walk in haste, one foot down as the other leaves the floor; and a run, each foot down for an eighth of it and
  // both off it between. The foot comes down all but under them and goes off far behind, the heel thrown up; then the
  // knee is brought through, high and bent, and the foot drawn back again before it is set down.
  private static readonly walks: Tread = { goes: 115, down: 22, lands: 0.28, on: 0.48, heel: 0.26, lifts: 0.95 };
  private static readonly walked: readonly Step[] = [[0.6, -21, 9, -0.85], [0.74, 2, 8, -0.3], [0.88, 22, 4.5, 0.15]];
  private static readonly runs: Tread = { goes: 370, down: 13, lands: 0.1, on: 0.125, heel: 0.05, lifts: 0.95 };
  private static readonly ran: readonly Step[] = [[0.22, -36, 19, -1.15], [0.33, -29, 23.5, -1.2], [0.45, -7, 21, -0.8],
    [0.56, 13, 13, -0.3], [0.67, 24, 9, 0.05], [0.78, 29, 8, 0.1], [0.9, 23, 4, 0.12]];
  // skirt: whether they have a long one about their legs.
  static of(move: Move, part: number, skirt = false): Pose {
    return move === 'stand' ? this.stands(part) : this.going(part, move === 'run', skirt);
  }
  // At rest: the chest up, the arms at the sides, one foot a little before the other, and a breath.
  private static stands(part: number): Pose {
    const breath = 0.5 - 0.5 * Math.cos(part * 2 * Math.PI), arm: ArmPose = { swing: 0.03, out: 0.13 + 0.015 * breath,
      bend: 0.14 };
    return { down: 0.5, lean: -0.05 - 0.012 * breath, nod: 0.03, breath,
      arms: [arm, { ...arm, swing: 0.07, bend: 0.18 }],
      feet: [{ ahead: -1, up: 0 }, { ahead: 3, up: 0 }] };
  }
  private static going(part: number, runs: boolean, skirt: boolean): Pose {
    const { cos, PI } = Math, feet = [0, 0.5].map(off => this.foot(part + off, runs, skirt)) as [FootPose, FootPose];
    // The hips are lowest as a foot takes the weight and highest between; the shoulders go against them, and the arms
    // with the shoulders. The left foot is furthest before them at the time that is told.
    const time = runs ? 0.77 : 0, bob = cos((part - (runs ? 0.045 : 0.05)) * 4 * PI);
    const apart = -cos((part - time) * 2 * PI), left = (part - (runs ? 0.06 : 0.25)) * 2 * PI;
    return runs ? { down: 5 + 2.5 * bob, lean: 0.34 + 0.02 * bob, sway: -1.2 * cos(left), twist: 0.34 * apart,
      nod: -0.1 - 0.02 * bob, breath: 0.6, wind: 1, arms: [this.arm(apart, runs), this.arm(-apart, runs)], feet }
      : { down: 2.4 + 1.2 * bob, lean: 0.08, sway: -2 * cos(left), twist: 0.16 * apart, nod: 0.01, breath: 0.5,
        wind: 0.25, arms: [this.arm(apart, runs), this.arm(-apart, runs)], feet };
  }
  // by: how far the arm is swung, from -1, behind them, to 1.
  private static arm(by: number, runs: boolean): ArmPose {
    return runs ? { swing: by * 0.78 - 0.12, out: 0.2, bend: 1.42 + 0.26 * by }
      : { swing: by * 0.46, out: 0.12, bend: 0.3 + 0.24 * by };
  }
  // In a long skirt the feet are kept lower and the step is a little shorter before and behind, but the foot that is
  // down goes with the floor all the same.
  private static foot(part: number, runs: boolean, skirt: boolean): FootPose {
    const tread = runs ? this.runs : this.walks, steps = runs ? this.ran : this.walked;
    if (!skirt) { return Treads.foot(tread, steps, part); }
    return Treads.foot({ ...tread, down: tread.down - 2, on: runs ? 0.115 : 0.45 },
      steps.map(([when, ahead, up, toe]): Step => [when,
        ahead * (runs ? 0.77 : 0.9), up * (runs ? 0.56 : 0.78), toe * 0.9]), part);
  }
}
