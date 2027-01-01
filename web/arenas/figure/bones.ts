import { Joints, type Pose } from './joints';
import { Space, type V } from './space';

// The bones a figure's meshes hang on, by number: what each corner of a mesh is moved by. The left is told first.
export const Bone = { hips: 0, chest: 1, neck: 2, head: 3, upper: 4, fore: 6, hand: 8, thigh: 10, shin: 12, foot: 14 } as const;
interface Frame { o: V; r: V; f: V; u: V }

// How every bone has moved from where it is at rest, as plain numbers: twelve to a bone, three rows of four, a pose to
// a row. All are told of somebody facing east; the drawing turns them.
export class Bones {
  static readonly many = 16;
  static readonly wide = Bones.many * 12;
  // As the meshes are made: the arms a little out, so that there is a side to them.
  static readonly rest: Pose = { lean: 0, breath: 0, arms: [{ swing: 0, out: 0.3, bend: 0.12 }, { swing: 0, out: 0.3, bend: 0.12 }],
    feet: [{ ahead: 1, up: 0 }, { ahead: 1, up: 0 }] };
  static readonly still = new Joints(0, Bones.rest);
  private static readonly first = Bones.frames(Bones.still);
  private static limb(this: void, from: V, to: V, front: V): Frame {
    const u = Space.unit(Space.from(from, to)), f = Space.square(front, u);
    return { o: from, u, f, r: Space.cross(u, f) };
  }
  private static frames({ hips, chest, neck, head, low, high, face, arms, legs }: Joints): Frame[] {
    const { limb } = Bones, half = Space.unit(Space.between(high.u, face.u, 0.5));
    return [{ o: hips, ...low }, { o: chest, ...high }, limb(neck, Space.plus(neck, half), high.f), { o: head, ...face },
      ...arms.map(a => limb(a.shoulder, a.elbow, a.front)), ...arms.map(a => limb(a.elbow, a.hand, a.front)),
      ...arms.map(a => limb(a.hand, a.end, a.front)), ...legs.map(l => limb(l.top, l.knee, l.front)),
      ...legs.map(l => limb(l.knee, l.ankle, l.front)), ...legs.map(l => limb(l.ankle, Space.plus(l.ankle, l.toe), Space.up))];
  }
  static of(pose: Pose): Float32Array {
    const out = new Float32Array(this.wide);
    for (const [n, now] of this.frames(new Joints(0, pose)).entries()) {
      const was = this.first[n]!;
      for (let i = 0; i < 3; i++) {
        const row = [0, 1, 2].map(k => now.r[i]! * was.r[k]! + now.f[i]! * was.f[k]! + now.u[i]! * was.u[k]!) as unknown as V;
        out.set([...row, now.o[i]! - Space.dot(row, was.o)], n * 12 + i * 4);
      }
    }
    return out;
  }
  // A place, or a way, moved as a bone has.
  static moved(rows: Float32Array, bone: number, [x, y, z]: V, way = false): V {
    const s = bone * 12, by = way ? 0 : 1;
    return [0, 4, 8].map(i => rows[s + i]! * x + rows[s + i + 1]! * y + rows[s + i + 2]! * z + by * rows[s + i + 3]!) as unknown as V;
  }
}
