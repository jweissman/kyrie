import type { ArmPose, Pose } from '../figure/joints';
import { Moves, type Move } from '../figure/moves';
import { Stances, type Stance } from '../figure/stances';
import type { V } from '../figure/space';

// What somebody does where they stand or sit; and what they carry as they go.
export type Work = 'talks' | 'hears' | 'sells' | 'looks over' | 'sweeps' | 'sits' | 'rows' | 'keeps';
export type Load = 'basket' | 'sack' | 'yoke';
type Arms = Pose['arms'];
// A hand brought to a place: to the right, before them, and over the floor.
type Put = V;

// How the people of a town hold themselves at each moment of their work (DR-718): the same body and the same stances as
// whoever is played, with the hands and the back put otherwise.
export class Works {
  // How many moments of each are kept, and how many seconds one round of it lasts.
  static readonly rounds: Readonly<Record<Work, readonly [moments: number, lasts: number]>> = { talks: [20, 5.2],
    hears: [12, 6], sells: [20, 6.4], 'looks over': [16, 5], sweeps: [14, 1.9], sits: [12, 7], rows: [16, 2.6],
    keeps: [12, 9] };
  // So high is the step or the bench that somebody sits on, and the seat of a boat.
  private static readonly seats = { step: 23, boat: 36 } as const;
  static of(work: Work, stance: Stance, part: number): Pose {
    const rest = Stances.of(stance, 'stand', Moves.of('stand', part));
    switch (work) {
      case 'talks': return this.talks(rest, part);
      case 'hears': return this.hears(rest, part);
      case 'sells': return this.sells(rest, part);
      case 'looks over': return this.over(rest, part);
      case 'sweeps': return this.sweeps(rest, part);
      case 'sits': return this.sits(rest, part);
      case 'rows': return this.rows(rest, part);
      case 'keeps': return { ...rest, look: 0.5 * this.wave(part) ** 3, twist: 0.08 * this.wave(part) };
    }
  }
  private static wave(part: number, off = 0): number { return Math.sin((part + off) * 2 * Math.PI); }
  // How far into a stretch of a round it is, from 0 up to 1 and down again, and 0 outside it.
  private static swell(part: number, from: number, to: number): number {
    const t = (part - from) / (to - from);
    return t <= 0 || t >= 1 ? 0 : Math.min(1, 2.4 * Math.sin(t * Math.PI)) ** 2;
  }
  private static arms([left, right]: Arms, one?: Put, other?: Put, by: readonly [number, number] = [1, 1]): Arms {
    const put = (arm: ArmPose, to: Put | undefined, much: number): ArmPose => to ? { ...arm, to, by: much } : arm;
    return [put(left, one, by[0]), put(right, other, by[1])];
  }
  // First the one hand says something, and then both; the weight goes over as they do.
  private static talks(rest: Pose, part: number): Pose {
    const one = this.swell(part, 0.02, 0.5), both = this.swell(part, 0.5, 0.86), beat = this.wave(part * 5) * 4;
    return { ...rest, sway: 2 * this.wave(part), lean: 0.05 * both, nod: 0.05 + 0.06 * this.wave(part * 3),
      twist: 0.14 * one - 0.05 * both, look: 0.1 * this.wave(part),
      arms: this.arms(rest.arms, [-17, 19, 70 + beat], [15 + 4 * both, 22, 76 + 5 * one + beat],
        [0.9 * both, 0.95 * Math.max(one, both)]) };
  }
  // The arms folded, and now and then a nod.
  private static hears(rest: Pose, part: number): Pose {
    const nods = this.swell(part, 0.3, 0.42) + this.swell(part, 0.46, 0.58);
    return { ...rest, sway: -2.4 + this.wave(part), nod: 0.03 + 0.16 * nods, look: 0.08 * this.wave(part, 0.3),
      arms: this.arms(rest.arms, [7, 13.5, 73], [-7, 15.5, 70]) };
  }
  // One hand on the board before them, and the other held out over what lies there, from one end of it to the other.
  private static sells(rest: Pose, part: number): Pose {
    const shows = this.swell(part, 0.05, 0.62), calls = this.swell(part, 0.68, 0.96), along = this.wave(part * 1.6);
    return { ...rest, lean: 0.14 * shows - 0.03, twist: 0.16 * along * shows, look: 0.35 * along, nod: 0.1 * shows,
      arms: this.arms(rest.arms, [-15, 22, 56], [14 + 12 * along * shows, 26 + 4 * shows, 62 + 30 * calls],
        [0.9, Math.max(shows, calls)]) };
  }
  // Bent over what is for sale, a hand going to it and to their chin.
  private static over(rest: Pose, part: number): Pose {
    const takes = this.swell(part, 0.1, 0.55), thinks = this.swell(part, 0.6, 0.95);
    return { ...rest, lean: 0.1 + 0.2 * takes, nod: 0.28 - 0.1 * thinks, look: 0.15 * this.wave(part),
      arms: this.arms(rest.arms, undefined, [10 - 4 * thinks, 27 - 15 * thinks, 58 + 32 * thinks],
        [0, Math.max(takes, thinks)]) };
  }
  // Both hands on the broom, which goes from one side of them to the other and is lifted back.
  private static sweeps(rest: Pose, part: number): Pose {
    const over = this.wave(part, 0.25), up = Math.max(0, this.wave(part)) * 5;
    const low: Put = [9 + 7 * over, 20, 56 + up], high: Put = [-9 + 2 * over, 15, 80 + up];
    return { ...rest, down: 2.5, lean: 0.2, twist: 0.2 * over, nod: 0.2, sway: 1.5 * over,
      feet: [{ ahead: 9, up: 0, wide: 2 }, { ahead: -7, up: 0, wide: 2 }], arms: this.arms(rest.arms, high, low),
      right: [high[0] - low[0], high[1] - low[1], high[2] - low[2]] };
  }
  // On a step, the hands between the knees, looking about.
  private static sits(rest: Pose, part: number): Pose {
    const { step } = this.seats;
    return { ...rest, down: step, sway: 0, twist: 0, lean: 0.24 + 0.02 * this.wave(part), nod: 0.02,
      look: 0.5 * this.wave(part) ** 3,
      feet: [{ ahead: 27, up: 0, wide: 1.5 }, { ahead: 22, up: 0, wide: 2.5 }],
      arms: this.arms(rest.arms, [-5, 27, 41], [5, 28, 39]) };
  }
  // Reaching forward with the blades out of the water, and lying back on them.
  static readonly boat = { ahead: 33, up: 5 } as const;
  private static rows(rest: Pose, part: number): Pose {
    const pulls = -this.wave(part, 0.25), lifts = Math.max(0, this.wave(part, 0.5)), { ahead, up } = this.boat;
    const before = 27 - 11 * pulls, high = 45 - 7 * lifts, dips = -0.34 + 0.24 * lifts;
    return { ...rest, down: this.seats.boat, sway: 0, twist: 0, lean: 0.16 - 0.3 * pulls, nod: 0.04,
      feet: [{ ahead, up, wide: 0 }, { ahead, up, wide: 0 }],
      arms: this.arms(rest.arms, [-15, before, high], [15, before, high]),
      left: [-1, 0.5 * pulls, dips], right: [1, 0.5 * pulls, dips] };
  }
  // As they go or stand with something carried: the legs as ever, and the arms about it.
  static laden(load: Load | undefined, stance: Stance, [move, part]: readonly [Move, number]): Pose {
    const pose = Stances.of(stance, move, Moves.of(move, part)), { lean = 0, down = 0, twist = 0 } = pose;
    switch (load) {
      case 'basket': return { ...pose, lean: lean - 0.07, twist: twist * 0.4, left: [0, 0, 1],
        arms: this.arms(pose.arms, [-12.5, 17, 59], [12.5, 17, 59]) };
      case 'sack': return { ...pose, lean: lean + 0.17, down: down + 1, twist: twist * 0.5,
        arms: this.arms(pose.arms, undefined, [13, 16, 91]) };
      case 'yoke': return { ...pose, lean: lean + 0.07, down: down + 1, twist: twist * 0.25,
        arms: this.arms(pose.arms, [-27, 6, 88], [27, 6, 88]) };
      case undefined: return pose;
    }
  }
}
