import { Cloths } from './cloths';
import { Joints, type Arm, type Pose } from './joints';
import { Space, type V } from './space';

// The bones a figure's meshes hang on, by number: what each corner of a mesh is moved by. The left is told first. What
// hangs on the last goes round the head by itself, and then with it (crowd-words). joint: over either shoulder, turned
// the most of the way that the arm is swung from the chest, so that what goes round the joint keeps its thickness
// however the arm swings.
export const Bone = { hips: 0, chest: 1, neck: 2, head: 3, upper: 4, fore: 6, hand: 8, thigh: 10, shin: 12,
  foot: 14, right: 16, left: 17, skirt: 18, cloak: 23, joint: 25, round: 27 } as const;
interface Frame { o: V; r: V; f: V; u: V }

// How every bone has moved from where it is at rest, as plain numbers: twelve to a bone, three rows of four, a pose to
// a row. All are told of somebody facing east; the drawing turns them.
export class Bones {
  static readonly many = 27;
  static readonly wide = Bones.many * 12;
  // As the meshes are made: the arms a little out, so that there is a side to them.
  static readonly rest: Pose = { lean: 0, breath: 0, arms: [{ swing: 0, out: 0.3, bend: 0.12 },
  { swing: 0, out: 0.3, bend: 0.12 }],
    feet: [{ ahead: 1, up: 0 }, { ahead: 1, up: 0 }] };
  static part = 0.7;
  static readonly still = new Joints(0, Bones.rest);
  private static readonly first = Bones.frames(Bones.still);
  private static limb(this: void, from: V, to: V, front: V): Frame {
    const u = Space.unit(Space.from(from, to)), f = Space.square(front, u);
    return { o: from, u, f, r: Space.cross(u, f) };
  }
  private static frames({ hips, chest, neck, head, low, high, face, arms, legs, pose }: Joints): Frame[] {
    const { limb } = Bones, half = Space.unit(Space.between(high.u, face.u, 0.5));
    return [{ o: hips, ...low }, { o: chest, ...high }, limb(neck, Space.plus(neck, half), high.f),
      { o: head, ...face },
      ...arms.map(a => limb(a.shoulder, a.elbow, a.front)), ...arms.map(a => limb(a.elbow, a.hand, a.front)),
      ...arms.map(a => limb(a.hand, a.end, a.front)), ...legs.map(l => limb(l.top, l.knee, l.front)),
      ...legs.map(l => limb(l.knee, l.ankle, l.front)), ...legs.map(l => limb(l.ankle, Space.plus(l.ankle, l.toe),
      Space.up)), ...arms.map((_, n) => Bones.held(arms[1 - n]!, n ? pose.left : pose.right,
        n === 0, pose.stroke))];
  }
  // Length of staff or spear below the grip.
  static readonly shaft = 59.8;
  // Wrist joint in the grip's local frame, relative to the centre of the shaft.
  static readonly wrist: V = [-4.86, 0, 0.7];
  static grip({ hand, end }: Arm): V { return Space.between(hand, end, 0.55); }
  // What a hand has hold of: where the fingers shut on it, and the way it stands, told to the right, before them and
  // up.
  private static held(arm: Arm, aim: V | undefined, weapon: boolean, stroke?: Pose['stroke']): Frame {
    const { hand, way } = arm;
    const [right, before, up] = aim ?? [0, 0, 1], axis = Space.unit([before, right, up]);
    if (!weapon || !aim) {
      const f = Space.square([1, 0, 0], axis);
      return { o: Bones.grip(arm), u: axis, f, r: Space.cross(axis, f) };
    }
    const u = stroke ? Bones.cut(arm, axis, stroke) : axis;
    const f = Space.square(Math.abs(Space.dot(way, u)) > 0.9999 ? arm.front : way, u);
    const [x, , z] = Bones.wrist;
    return { o: Space.plus(Space.plus(hand, f, -x), u, -z), u, f, r: Space.cross(u, f) };
  }
  // The elbow gives the plane of the swing. Roll the thumb about the forearm and
  // bend the wrist in that plane. Start and finish at the bearing of the carried blade.
  private static cut({ way, front }: Arm, axis: V, { rest, given }: NonNullable<Pose['stroke']>): V {
    const roll = Math.atan2(Space.dot(axis, Space.cross(rest.way, rest.front)),
      Space.dot(axis, rest.front));
    const thumb = Space.turn(front, way, roll * (1 - given) - Math.PI / 2 * given);
    const tilt = Math.asin(Math.max(-1, Math.min(1, Space.dot(axis, rest.way))));
    const angle = tilt * (1 - given) + 0.32 * given;
    return Space.turn(thumb, Space.cross(thumb, way), angle);
  }
  // late: how they held themselves at the two moments before, by which their clothes still hang.
  static of(pose: Pose, late: readonly [Pose, Pose] = [pose, pose]): Float32Array {
    const out = new Float32Array(this.wide), own = new Joints(0, pose);
    for (const [n, now] of this.frames(own).entries()) {
      const { r, f, u, o: [x, y, z] } = this.first[n]!;
      for (let i = 0; i < 3; i++) {
        const at = n * 12 + i * 4, a = now.r[i]!, b = now.f[i]!, c = now.u[i]!;
        const p = a * r[0] + b * f[0] + c * u[0], q = a * r[1] + b * f[1] + c * u[1],
          s = a * r[2] + b * f[2] + c * u[2];
        out[at] = p; out[at + 1] = q; out[at + 2] = s; out[at + 3] = now.o[i]! - p * x - q * y - s * z;
      }
    }
    const [one, two] = late.map(p => p === pose ? own : new Joints(0, p)) as [Joints, Joints];
        out.set(Cloths.of([own, one, two], this.still), Bone.skirt * 12);
    for (const side of [0, 1] as const) { this.joint(out, side, own.arms[side]); }
    return out;
  }
    // Only as far as the arm is swung is it turned, and not as it is wrung: that is for the elbow.
  private static joint(rows: Float32Array, side: 0 | 1, { shoulder, elbow }: Arm): void {
    const { shoulder: was, elbow: under } = this.still.arms[side], ways: V[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const one = this.moved(rows, Bone.chest, Space.unit(Space.from(was, under)), true),
      two = Space.unit(Space.from(shoulder, elbow));
    const about = Space.unit(Space.cross(one, two)), by = Math.acos(Math.max(-1, Math.min(1, Space.dot(one, two))))
      * this.part;
    const turned = ways.map(way => Space.turn(this.moved(rows, Bone.chest, way, true), about, by));
    for (let i = 0; i < 3; i++) {
      const row = turned.map(way => way[i]!) as unknown as V;
      rows.set([...row, shoulder[i]! - Space.dot(row, was)], (Bone.joint + side) * 12 + i * 4);
    }
  }
  // A place, or a way, moved as a bone has.
  static moved(rows: Float32Array, bone: number, [x, y, z]: V, way = false): V {
    const s = bone * 12, by = way ? 0 : 1;
    return [0, 4, 8].map(i => rows[s + i]! * x + rows[s + i + 1]! * y + rows[s + i + 2]! * z + by
      * rows[s + i + 3]!) as unknown as V;
  }
}
