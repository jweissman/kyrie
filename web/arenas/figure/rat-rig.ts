import { Rig, type Moved } from '../beasts/rig';
import { RatBone, RatMesh } from './rat-mesh';
import type { V } from './space';

// How a rat holds itself at a moment, in hundredths of a square and by angles; what is not told is as it stands.
// on, aside, up: how far all of it has moved. pitch: how far its front is lifted, about its haunches; turn: brought
// aside; over: rolled, its right side up. arch: how far its back is bent, its middle up, and under nothing where it is
// stretched hollow. head, look: how far that is lifted over the level, and to the right. hind, fore: how far each pair
// of its feet is ahead of where it stands, and how high; spread: how far apart a pair is, one before the other. slack:
// how far its legs hang loose, from 0 to 1. tail: how high its end is over where it lies; sway, when: how far it
// goes to either side, and when.
export interface Held { on: number; aside: number; up: number; pitch: number; turn: number; over: number; arch: number;
  head: number; look: number; hind: number; hindUp: number; fore: number; foreUp: number; spread: number;
  slack: number; tail: number; sway: number; when: number }
// The feet by themselves, where they do not go in pairs: how far ahead of the middle of it, and how high.
export type Feet = readonly (readonly [ahead: number, up: number])[];

// The bones of a rat brought to where it holds itself. Whatever it is at, no part of its body goes into the floor, its
// tail hangs by its own weight, and its feet are where they are told to be.
export class RatRig {
  static readonly stands: Held = { on: 0, aside: 0, up: 0, pitch: 0, turn: 0, over: 0, arch: 0, head: 0.06, look: 0,
    hind: 0, hindUp: 0, fore: 0, foreUp: 0, spread: 0, slack: 0, tail: 0, sway: 0.1, when: 0 };
  // Where its back bends, and about what it is lifted and rolled.
  private static readonly middle: V = [-3, 0, 9];
  private static readonly haunch: V = [-12, 0, 5];
  private readonly rig = new Rig();
  private constructor(private readonly held: Held) {}
  static of(held: Partial<Held>, feet?: Feet): Float32Array {
    const one = new RatRig({ ...RatRig.stands, ...held });
    one.trunk();
    one.tail();
    one.legs(feet);
    return one.rig.rows;
  }
  private trunk(): void {
    this.raised(0);
    const low = this.lowest();
    if (low < 0.4) { this.raised(0.4 - low); }
  }
  private raised(by: number): void {
    const { rig, held: { on, aside, up, pitch, turn, over, arch, head, look } } = this, { middle, haunch } = RatRig;
    const rolled = Rig.turned([0, 0, 8], { over }), lifted = Rig.turned(haunch, { lift: pitch, aside: turn });
    const root = Rig.then(Rig.turned([0, 0, 0], {}, [on, aside, up + by]), Rig.then(lifted, rolled));
    rig.hang(RatBone.rump, root, middle, { lift: arch });
    const fore = rig.hang(RatBone.fore, root, middle, { lift: -arch });
    // It keeps its head level, as far as it is not rolled over.
    const off = Math.atan2(fore[8]!, Math.hypot(fore[0]!, fore[4]!)) * Math.cos(over);
    rig.hang(RatBone.head, RatBone.fore, [13, 0, 8], { lift: head - off, aside: look });
  }
  private lowest(): number {
    let low = Infinity;
    for (const [x, z, w, d, [one]] of RatMesh.body) {
      for (const [y, high] of [[w, 0], [-w, 0], [0, -d], [0, d]] as const) {
        low = Math.min(low, Rig.put(this.rig.of(one), [x, y, z + high])[2]);
      }
    }
    return low;
  }
  // Each length of it from where the last one ends, by a way of its own and not its body's: so high, and so far aside.
  private tail(): void {
    const { rig, held: { tail, sway, when, turn } } = this, { body: [[x, z]] } = RatMesh as unknown as { body: [V] };
    let at = Rig.put(rig.of(RatBone.rump), [x + 1, 0, z]);
    for (const [i, [from, , high]] of RatRig.lengths.entries()) {
      const want = high + tail * (i + 1) / 4, most = 0.4 + 0.15 * i;
      const lift = Math.max(-most, Math.min(most, (at[2] - want) / 9));
      const aside = turn + sway * (0.5 + 0.3 * i) * Math.sin(when - 0.9 * i), was = RatMesh.tail[i]!;
      const moved = Rig.turned([from, 0, was[1]], { lift, aside }, [at[0] - from, at[1], at[2] - was[1]]);
      rig.set(RatBone.tail + i, moved);
      const next = RatMesh.tail[i + 1];
      if (next) { at = Rig.put(moved, [next[0], 0, next[1]]); }
    }
  }
  // Of each length of the tail: where it begins, and how high its end lies.
  private static readonly lengths = RatMesh.tail.map(([x], i) => [x, 0, [3.4, 2.4, 1.9, 1.6][i]!] as const);
  private legs(feet?: Feet): void {
    const { rig, held } = this, { on, aside, slack } = held;
    for (const [i, [top, knee, foot]] of RatMesh.legs.entries()) {
      const behind = i < 2, body = rig.of(behind ? RatBone.rump : RatBone.fore), side = (i % 2 - 0.5) * held.spread;
      const [ahead, up] = feet?.[i] ?? (behind ? [held.hind + side, held.hindUp] : [held.fore - side, held.foreUp]);
      const aim = Rig.back(body, [on + foot[0] + ahead, aside + foot[1], foot[2] + up]);
      // Loose, they are a little bent and swung out along it.
      const loose: V = [top[0] + (behind ? -7 : 6) + side, 0, top[2] - 8];
      const to = [0, 2].map(k => aim[k]! + (loose[k]! - aim[k]!) * slack) as [number, number];
      this.reach(RatBone.leg + i * 2, body, [top, knee, foot], to);
    }
  }
  private static far(this: void, p: V, q: V): number { return Math.hypot(q[0] - p[0], q[2] - p[2]); }
  private static way(this: void, p: V, q: V): number { return Math.atan2(q[2] - p[2], q[0] - p[0]); }
  private reach(bone: number, body: Moved, [top, knee, foot]: readonly [V, V, V], [x, z]: readonly [number, number]):
  void {
    const { far, way } = RatRig;
    const a = far(top, knee), b = far(knee, foot), to: V = [x, 0, z], whole = far(top, to) || 1;
    const d = Math.max(Math.abs(a - b) + 0.3, Math.min(a + b - 0.1, whole));
    const open = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
    const one = way(top, to) + (top[0] < 0 ? open : -open), bent: V = [top[0] + Math.cos(one) * a, 0,
      top[2] + Math.sin(one) * a];
    const end: V = [top[0] + (x - top[0]) * d / whole, 0, top[2] + (z - top[2]) * d / whole];
    const upper = one - way(top, knee);
    this.rig.hang(bone + 1, this.rig.hang(bone, body, top, { lift: upper }), knee,
      { lift: way(bent, end) - way(knee, foot) - upper });
  }
}
