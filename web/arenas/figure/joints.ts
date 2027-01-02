import { Space, type Turned, type V } from './space';

// An arm by its angles: swung forward, held out from the side, bent at the elbow, and turned in or out at the shoulder.
// Or to: a place its hand is to reach, to the right of the hips, before them, and over the floor; and then the elbow is
// wherever that leaves it. So much of the one and the other as by says.
export interface ArmPose { swing: number; out: number; bend: number; turn?: number; to?: V; by?: number }
// A foot: how far before the hips, how high, and how far its toe is up, by an angle; wide: how far out of its own line;
// turn: how far it is turned from the way they face, to the right.
export interface FootPose { ahead: number; up: number; toe?: number; wide?: number; turn?: number }
// How somebody holds themselves at one moment. Angles in radians, lengths in hundredths of a square. down: how far the
// hips are let down; lean, twist, nod, look: bent forward, the shoulders turned, the head bent and turned; sway: the
// hips to the right; breath: how full the chest is, from 0 to 1; lies: how far they have gone down, to their back. The
// left is told first.
export interface Pose { down?: number; lean?: number; twist?: number; sway?: number; nod?: number; look?: number;
  breath?: number; lies?: number; wind?: number;
  stroke?: { rest: Arm; given: number };
  right?: V; left?: V; arms: readonly [ArmPose, ArmPose];
  feet: readonly [FootPose, FootPose] }
export interface Arm { root: V; shoulder: V; elbow: V; hand: V; end: V; front: V; way: V }
export interface Leg { top: V; knee: V; ankle: V; front: V; toe: V }

// The joints of a body in space, seventeen of them, from how it holds itself and which way it faces.
export class Joints {
  static readonly long = { hip: 53, thigh: 24.5, shin: 23.5, ankle: 6, waist: 9, chest: 18, neck: 12.5, head: 11.5,
    upper: 17.5, fore: 15.5, palm: 7, wide: 16, hips: 7.6 } as const;
  readonly hips: V;
  readonly waist: V;
  readonly chest: V;
  readonly neck: V;
  readonly head: V;
  readonly low: Turned;
  readonly high: Turned;
  readonly face: Turned;
  readonly arms: readonly [Arm, Arm];
  readonly legs: readonly [Leg, Leg];
  readonly breath: number;
  readonly wind: number;
  constructor(readonly facing: number, readonly pose: Pose) {
    const { down = 0, lean = 0, twist = 0, sway = 0, nod = 0, look = 0, breath = 0 } = pose, { long } = Joints;
    this.breath = breath;
    this.wind = pose.wind ?? 0;
    this.low = Space.turned(facing - twist * 0.5, lean * 0.35);
    this.high = Space.turned(facing + twist, lean);
    // The head is held up however the chest is bent.
    this.face = Space.turned(facing + look, lean * 0.3 + nod);
    this.hips = Space.plus([0, 0, long.hip - down], this.low.r, sway);
    this.waist = Space.plus(this.hips, Space.turned(facing, lean * 0.6).u, long.waist);
    this.chest = Space.plus(this.waist, this.high.u, long.chest);
    this.neck = Space.plus(Space.plus(this.chest, this.high.u, long.neck), this.high.f, 0.8);
    this.head = Space.plus(this.neck, this.face.u, long.head);
    const [left, right] = pose.arms, [one, other] = pose.feet;
    this.arms = [this.arm(left, -1), this.arm(right, 1)];
    this.legs = [this.leg(one, -1, sway), this.leg(other, 1, sway)];
  }
    // A place on the chest: so far to one side of a place there, and so far up.
  private on(from: V, by: number, up: number): V {
    return Space.plus(Space.plus(from, this.high.r, by), this.high.u, up);
  }
  // side: -1 the left, 1 the right.
  private arm({ swing, out, bend, turn = 0, to, by = 1 }: ArmPose, side: number): Arm {
    const { high, chest, breath } = this, { long } = Joints;
    const shoulder = this.on(chest, side * long.wide, 6 + breath * 0.7), root = this.on(chest, side * 5, 7.5),
      back: V = [-high.u[0], -high.u[1], -high.u[2]];
    const fore = Space.turn(high.f, high.r, -swing), hangs = Space.turn(Space.turn(back, high.r, -swing), fore,
      side * out);
    const hinge = Space.turn(Space.turn(high.r, fore, side * out), hangs, side * turn);
    const elbow = Space.plus(shoulder, hangs, long.upper), way = Space.turn(hangs, hinge, -bend);
    const hand = Space.plus(elbow, way, long.fore);
    if (to) { return this.reach({ root, shoulder }, Space.between(hand, this.place(to), by), side); }
    return { root, shoulder, elbow, hand, end: Space.plus(hand, way, long.palm), way,
      front: Space.unit(Space.cross(hangs, hinge)) };
  }
  // A place told from the floor under the hips: so far to the right, before them, and up.
  place([right, before, up]: V): V {
    const { f, r } = Space.turned(this.facing);
    return [f[0] * before + r[0] * right, f[1] * before + r[1] * right, up];
  }
  // The arm by where its hand is to be, the elbow down and out.
  private reach({ root, shoulder }: Pick<Arm, 'root' | 'shoulder'>, to: V, side: number): Arm {
    const { upper, fore, palm } = Joints.long, { high } = this, whole = upper + fore - 0.2,
      line = Space.from(shoulder, to);
    const d = Math.max(Math.abs(upper - fore) + 1, Math.min(whole, Math.hypot(...line))), along = Space.unit(line);
    const on = (upper ** 2 - fore ** 2 + d * d) / (2 * d), bent = Math.sqrt(Math.max(0, upper ** 2 - on ** 2));
    const down = Space.square(Space.plus(Space.plus([0, 0, -1], high.r, side * 0.75), high.f, -0.35), along);
    const elbow = Space.plus(Space.plus(shoulder, along, on), down, bent), hand = Space.plus(shoulder, along, d);
    const way = Space.unit(Space.from(elbow, hand));
    return { root, shoulder, elbow, hand, end: Space.plus(hand, way, palm), way,
      front: Space.square([-down[0], -down[1], -down[2]], way) };
  }
  // The foot is where it is set, and the knee wherever that leaves it, before them and a little out.
  private leg({ ahead, up, toe = 0, wide = 0, turn = 0 }: FootPose, side: number, sway: number): Leg {
    const { long } = Joints, { low, hips, facing } = this, { f, r } = Space.turned(facing);
    const top = Space.plus(hips, low.r, side * long.hips);
    const set = Space.plus(Space.plus([0, 0, long.ankle + up], r, side * (long.hips + 0.8 + wide) + sway * 0.3), f,
      ahead - 2);
    const way = Space.from(top, set), far = Math.hypot(...way), most = long.thigh + long.shin - 0.2;
    const ankle = far > most ? Space.plus(top, way, most / far) : set, d = Math.min(far, most), along = Space.unit(way);
    const down = (long.thigh ** 2 - long.shin ** 2 + d * d) / (2 * d),
      bent = Math.sqrt(Math.max(0, long.thigh ** 2 - down ** 2));
    const front = Space.square(Space.plus(f, r, side * 0.14 + turn * 0.6), along);
    const turned = facing + side * (0.16 + wide * 0.02) + turn;
    return { top, knee: Space.plus(Space.plus(top, along, down), front, bent), ankle, front,
      toe: [Math.cos(turned) * Math.cos(toe), Math.sin(turned) * Math.cos(toe), Math.sin(toe)] };
  }
}
