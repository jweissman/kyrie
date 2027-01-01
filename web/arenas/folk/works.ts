import type { ArmPose, Pose } from '../figure/joints';
import { Moves, type Move } from '../figure/moves';
import { Stances, type Stance } from '../figure/stances';
import type { V } from '../figure/space';
import { Strides } from './strides';

// What somebody does where they stand or sit; and what they carry as they go.
export type Work = 'talks' | 'hears' | 'sells' | 'looks over' | 'sweeps' | 'sits' | 'rows' | 'keeps'
  | 'writes' | 'treads' | 'hooks' | 'wipes';
export type Load = 'basket' | 'sack' | 'yoke' | 'jar' | 'cart';
type Arms = Pose['arms'];
// A hand brought to a place: to the right, before them, and over the floor.
type Put = V;

// How the people of a town hold themselves at each moment of their work (DR-718): the same body and the same stances as
// whoever is played, with the hands and the back put otherwise.
export class Works {
  // How many moments of each are kept, and how many seconds one round of it lasts.
  static readonly rounds: Readonly<Record<Work, readonly [moments: number, lasts: number]>> = { talks: [20, 5.2],
    hears: [12, 6], sells: [20, 6.4], 'looks over': [16, 5], sweeps: [14, 1.9], sits: [12, 7], rows: [16, 2.6],
    keeps: [12, 9], writes: [20, 6.5], treads: [Strides.moments, 1], hooks: [16, 2.6], wipes: [14, 3.2] };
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
      case 'writes': return this.writes(rest, part);
      case 'treads': return this.treads(part);
      case 'hooks': return this.hooks(rest, part);
      case 'wipes': return this.wipes(rest, part);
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
  // Sitting down, so far of the way: they bend, the hips go back to the seat and down, slower as they come on to it,
  // and then the back comes up. The feet stay where they are.
  static readonly settles = { moments: 16, lasts: 1.15, back: 24 } as const;
  static back(part: number): number { return this.eased((part - 0.04) / 0.72); }
  private static eased(t: number): number { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); }
  static sitting(stance: Stance, part: number): Pose {
    const rest = Stances.of(stance, 'stand', Moves.of('stand', 0)), sits = this.sits(rest, 0), back = this.back(part);
    const { sin, PI } = Math, bends = sin(Math.min(1, part / 0.86) * PI), sinks = this.eased((part - 0.1) / 0.72);
    const gives = part > 0.78 ? sin((part - 0.78) / 0.22 * PI) : 0, lies = this.eased((part - 0.5) / 0.45);
    const own = (k: 'sway' | 'twist' | 'nod' | 'lean' | 'down', by: number): number => (rest[k] ?? 0) * (1 - by) + (sits[k] ?? 0) * by;
    return { ...rest, sway: own('sway', back), twist: own('twist', back), nod: own('nod', back) - 0.12 * bends,
      lean: own('lean', back) + 0.42 * bends + 0.05 * gives, down: own('down', sinks) + 1.6 * gives,
      feet: rest.feet.map(f => ({ ...f, ahead: f.ahead + this.settles.back * back, up: 0 })) as unknown as Pose['feet'],
      arms: sits.arms.map((arm, i) => ({ ...rest.arms[i]!, swing: rest.arms[i]!.swing + 0.5 * bends, to: arm.to, by: lies })) as unknown as Arms };
  }
  // On a step, the hands between the knees, looking about.
  private static sits(rest: Pose, part: number): Pose {
    const { step } = this.seats;
    return { ...rest, down: step, sway: 0, twist: 0, lean: 0.24 + 0.02 * this.wave(part), nod: 0.02,
      look: 0.5 * this.wave(part) ** 3,
      feet: rest.feet.map(f => ({ ...f, ahead: f.ahead + this.settles.back, up: 0 })) as unknown as Pose['feet'],
      arms: this.arms(rest.arms, [-5, 27, 41], [5, 28, 39]) };
  }
  // A board on the left arm, and a pen that goes along it line by line; and between two of them a look up at what is
  // being counted.
  private static writes(rest: Pose, part: number): Pose {
    const up = this.swell(part, 0.68, 0.98), line = (part * 4) % 1, pen = this.wave(part * 18) * 0.7 * (1 - up);
    return { ...rest, sway: 2.2, lean: 0.06 - 0.06 * up, nod: 0.34 - 0.36 * up, look: -0.12 + 0.5 * up, left: [0.05, -0.42, 1],
      right: [0.6, -0.5, 1], arms: this.arms(rest.arms, [-9, 17, 71], [-2 + 9 * line + 7 * up, 24.5 - (part * 4 - line) * 1.2, 80
        + pen - 7 * up]) };
  }
  // In a wheel, both hands on the bar before them: it is the boards that go.
  private static treads(part: number): Pose {
    const pose = Strides.of('treads', part), low = (pose.down ?? 0) * 0.5;
    return { ...pose, twist: (pose.twist ?? 0) * 0.3, nod: 0.12, arms: this.arms(pose.arms, [-13, 25, 80 - low], [13, 25, 80 - low]) };
  }
  // Both hands up to a hook that hangs over them, and it is drawn down and made fast.
  private static hooks(rest: Pose, part: number): Pose {
    const up = this.swell(part, 0, 0.55), fast = this.swell(part, 0.5, 1), z = 70 + 44 * up;
    return { ...rest, lean: 0.14 * fast - 0.1 * up, nod: 0.15 * fast - 0.35 * up, down: 1 - 2 * up + 2 * fast,
      arms: this.arms(rest.arms, [-5, 17 - 3 * up, z + 3], [6, 18 - 3 * up, z - 3 + 4 * this.wave(part * 4) * fast]) };
  }
  // The back of a hand drawn over the brow, and the other on the hip.
  private static wipes(rest: Pose, part: number): Pose {
    const over = this.swell(part, 0.1, 0.72), by = this.wave(part, 0.1);
    return { ...rest, sway: 2.6, lean: 0.07 - 0.12 * over, nod: 0.14 - 0.2 * over,
      arms: this.arms(rest.arms, [-19, 3, 56], [6 - 7 * by, 14, 108], [0.9, over]) };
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
  // Taking up what stands on the floor before them, so far of the way: down to it by the knees, a hand on either side,
  // and up with it to where it is carried. Setting it down is the same, backward.
  static readonly stoops = { moments: 18, lasts: 1.5, holds: 0.5 } as const;
  static takes(load: Load, stance: Stance, part: number): Pose {
    const rest = Stances.of(stance, 'stand', Moves.of('stand', 0)), up = this.laden(load, stance, ['stand', 0]);
    const low = this.low(load, rest), down = this.eased(part / 0.42), rises = this.eased((part - 0.52) / 0.48);
    return part < this.stoops.holds ? this.mixed(rest, low, down) : this.mixed(low, up, rises);
  }
  // With both hands at what stands there.
  private static low(load: Load, rest: Pose): Pose {
    const wide = load === 'basket' ? 12.5 : 10;
    return { ...rest, down: 19, lean: 0.82, nod: 0.12, sway: 0, twist: 0, look: 0, left: [0, 0, 1], right: [0, 0, 1],
      feet: [{ ahead: 9, up: 0, wide: 4 }, { ahead: -7, up: 1.5, toe: -0.25, wide: 3 }],
      arms: this.arms(rest.arms, [-wide, 25, 22], [wide, 25, 24]) };
  }
  private static mixed(a: Pose, b: Pose, t: number): Pose {
    const own = (k: 'down' | 'lean' | 'nod' | 'sway' | 'twist' | 'look'): number => (a[k] ?? 0) * (1 - t) + (b[k] ?? 0) * t;
    const way = (one?: V, other?: V): V | undefined => one && other ? one.map((n, i) => n * (1 - t) + other[i]! * t) as unknown as V
      : other ?? one;
    const some = <T extends object>(one: T, other: T): T => Object.fromEntries(Object.keys({ ...one, ...other }).map(k => {
      const [x, y] = [one[k as keyof T] as V | number | undefined, other[k as keyof T] as V | number | undefined];
      return [k, Array.isArray(x ?? y) ? way(x as V, y as V) : ((x as number) ?? 0) * (1 - t) + ((y as number) ?? 0) * t];
    })) as T;
    const to = (arm: ArmPose): ArmPose => ({ ...arm, by: arm.to ? arm.by ?? 1 : 0 });
    return { ...b, down: own('down'), lean: own('lean'), nod: own('nod'), sway: own('sway'), twist: own('twist'),
      look: own('look'), left: way(a.left, b.left), right: way(a.right, b.right),
      arms: [0, 1].map(i => some(to(a.arms[i]!), to(b.arms[i]!))) as unknown as Arms,
      feet: [0, 1].map(i => some(a.feet[i]!, b.feet[i]!)) as unknown as Pose['feet'] };
  }
  // As they go or stand with something carried: the legs as ever, and the arms about it.
  static laden(load: Load | undefined, stance: Stance, [move, part]: readonly [Move, number]): Pose {
    const pose = this.goes(load, stance, [move, part]), { lean = 0, down = 0, twist = 0 } = pose, low = down * 0.8;
    switch (load) {
      case 'basket': return { ...pose, lean: lean - 0.09, twist: twist * 0.4, left: [0, 0, 1],
        arms: this.arms(pose.arms, [-12.5, 17, 61 - low], [12.5, 17, 61 - low]) };
      case 'sack': return { ...pose, lean: lean + 0.17, down: down + 1, twist: twist * 0.5,
        arms: this.arms(pose.arms, undefined, [13, 16, 92 - low]) };
      case 'yoke': return { ...pose, lean: lean + 0.07, down: down + 1, twist: twist * 0.25,
        arms: this.arms(pose.arms, [-27, 6, 89 - low], [27, 6, 89 - low]) };
      // On the shoulder, a hand at its side, and the head a little away from it.
      case 'jar': return { ...pose, lean: lean + 0.02, sway: (pose.sway ?? 0) - 1.5, twist: twist * 0.4, look: -0.16, right: [-0.14, -0.1, 1],
        arms: this.arms(pose.arms, undefined, [29, 3, 107 - low]) };
      case 'cart': return { ...pose, lean: move === 'walk' ? lean : 0.12, twist: twist * 0.2, nod: -0.06,
        arms: this.arms(pose.arms, [-14, 26, 50], [14, 26, 50]) };
      case undefined: return pose;
    }
  }
  // Each walks by what they wear and carry (Strides); only the hands are their stance's own.
  private static goes(load: Load | undefined, stance: Stance, [move, part]: readonly [Move, number]): Pose {
    if (move !== 'walk') { return Stances.of(stance, move, Moves.of(move, part)); }
    return Stances.of(stance.replace(' skirt ', ' free ') as Stance, move, Strides.of(this.gait(load, stance), part));
  }
  static gait(load: Load | undefined, stance: Stance): keyof typeof Strides.gaits {
    return load === 'cart' ? 'pushes' : load ? 'laden' : stance.includes(' skirt ') ? 'skirt' : 'free';
  }
}
