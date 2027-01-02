import { Bone, Bones } from './bones';
import { Ink } from './inks';
import { Space, type V } from './space';

// Rest dimensions of an adult on the common rig. Keep the length of a pace and the height of
// each grip. Narrow across the body after posing, before turning the person on the floor.
export class Stature {
  static readonly across = 0.70;
  static readonly depth = 0.78;
  static readonly head = 0.61;
  static readonly centre: V = [Bones.still.head[0], 0, 100];

  private static readonly arms = Bones.still.arms;
  static readonly weapon = Bones.grip(this.arms[1]);
  static readonly wrist = Space.plus(this.weapon, Bones.wrist);
  static readonly shield = Space.between(this.arms[0].elbow, this.arms[0].hand, 0.55);

  static fixed(bone: number, ink: number): V | undefined {
    if (bone === Bone.head || bone === Bone.round) { return this.centre; }
    if (bone === Bone.right) { return this.wrist; }
    if (bone === Bone.fore && (ink === Ink.wood || ink === Ink.steel || ink === Ink.shield)) { return this.shield; }
    return;
  }

  // The workshop reads the same packed corners as the vertex shader in crowd-words.
  static rest([x, y, z]: V, bone: number, axis: number, reach: number): V {
    if (bone === Bone.head || bone === Bone.round) {
      const [a, , c] = Bones.still.head;
      return [a + (x - a) * this.head, y * this.head, this.centre[2] + (z - c) * this.head];
    }
    if (bone >= Bone.skirt && bone < Bone.cloak) {
      // Let the hem regain its full depth as the legs spread in a stride.
      const ease = Math.min(1, this.depth + 0.5 * Math.max(0, reach - 1));
      return [x * ease, y, z];
    }
    if (bone < Bone.foot) {
      const pivot = bone < Bone.upper ? 0 : axis;
      return [pivot + (x - pivot) * this.depth, y, z];
    }
    return [x, y, z];
  }
}
