import { Space, type V } from '../figure/space';
import { Coat, type Cut, type Hide } from './hide';
import { Rig, type Moved } from './rig';
import { TwoBone as B, type TwoFrame } from './two-frame';

// How far a bow is brought up to its aim, how far the other hand has gone to the string, and how far that is drawn,
// each from 0 to 1; and whether an arrow is on it.
export interface Drawn { up: number; hand: number; pull: number; arrow?: boolean }

// A short bow in the left hand of a beast on two legs (OR-14334): its stave, its string, which goes with the hand that
// draws it, and the arrow on that. It is made as it hangs in a hand that is down, so that with the forearm level it
// stands up, and the arrow points ahead.
export class TwoBow {
  // The string's own bone, and the arrow's, which neither a limb nor a wing has.
  private static readonly bone = { string: 25, arrow: 26 } as const;
  // In parts of how tall they are: half its length; how far its string is from the hand; how far that is drawn; and how
  // long an arrow is.
  private static readonly is = { half: 0.37, brace: 0.13, draw: 0.3, long: 0.5 } as const;
  private static readonly nowhere: Moved = Array<number>(12).fill(0);
  private readonly grip: V;
  private readonly middle: V;
  constructor(private readonly to: TwoFrame) {
    const { m: { limb, high }, arms } = to, [x, y, z] = arms[0]![2];
    this.grip = [x + limb, y, z - limb * 3.4];
    this.middle = [this.grip[0], y, this.grip[2] + high * TwoBow.is.brace];
  }
  made(hide: Hide): void {
    const { to: { m: { high } }, grip: [x, y, z], middle } = this, { half, brace, long } = TwoBow.is;
    const on = [B.arm + 2] as const, string = [TwoBow.bone.string] as const, arrow = [TwoBow.bone.arrow] as const;
    const ends = [-1, 1].map((s): V => [x + s * half * high, y, z + high * brace]);
    const stave = [[-1, 1, 0.009], [-0.45, 0, 0.02], [0.45, 0, 0.02], [1, 1, 0.009]] as const;
    hide.tube(stave.map(([far, back, w]): Cut => ({ on, w: w * high, ink: Coat.wood,
      at: [x + far * half * high, y, z + back * brace * high] })), { sides: 3, ends: [false, false] });
    const [mx, , mz] = middle, thin = high * 0.009, [nock, neck, head, point, vane] = [0, 0.01, long, long + 0.07, 0.15]
      .map((far): V => [mx, y, mz - far * high]) as [V, V, V, V, V];
    for (const end of ends) {
      hide.flap([end, [mx, y - thin, mz], [mx, y + thin, mz]], [on, string, string], { ink: Coat.horn, thick: 1 });
    }
    hide.tube([{ at: neck, w: high * 0.009, on: arrow }, { at: head, w: high * 0.009, on: arrow }],
      { sides: 3, ink: Coat.wood, under: 0, ends: [false, false] });
    hide.spike(head, point, { w: high * 0.02, on: arrow, ink: Coat.iron, sides: 3 });
    for (const s of [-1, 1]) {
      hide.flap([nock, [mx + s * high * 0.045, y, mz - high * 0.02], vane], [arrow], { ink: Coat.horn, thick: 0.4 });
    }
  }
  // As it hangs in the hand, undrawn, with nothing on it.
  rests(rig: Rig): void {
    rig.set(TwoBow.bone.string, rig.of(B.arm + 2));
    rig.set(TwoBow.bone.arrow, TwoBow.nowhere);
  }
  // Both arms are brought from wherever they are to the bow and its string.
  draws(rig: Rig, { up, hand, pull, arrow = false }: Drawn): void {
    const { to: { m: { high, arm }, arms }, middle } = this, chest = rig.of(B.chest);
    const { string, arrow: on } = TwoBow.bone;
    const [top, , wrist] = arms[0]!, [x, y, z] = Rig.put(chest, top), fore = rig.of(B.arm + 1);
    const held = Math.atan2(fore[8]!, fore[0]!), lift = held + (Math.PI / 2 - held) * up;
    const at = Space.between(Rig.put(fore, wrist), [x + arm * 0.9, y * 0.55, z + high * 0.015], up);
    this.reach(rig, 0, { at, pole: [0, -0.4, -1] });
    const grips = Rig.turned(wrist, { lift, over: 0.16 * up }, Space.from(wrist, at));
    rig.set(B.arm + 2, grips);
    const back = pull * TwoBow.is.draw * high;
    const strung = Rig.then(grips, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, back]);
    rig.set(string, strung);
    rig.set(on, arrow ? strung : TwoBow.nowhere);
    const other = rig.of(B.arm + 4), [, , right] = arms[1]!;
    const to = Space.between(Rig.put(other, right), Rig.put(strung, middle), hand);
    this.reach(rig, 1, { at: to, pole: [-0.9, 0.7, 0.15] });
  }
  // An arm whose wrist is brought to a place, its elbow toward a side.
  private reach(rig: Rig, side: 0 | 1, { at, pole }: { at: V; pole: V }): void {
    const [top, elbow, wrist] = this.to.arms[side]!, first = B.arm + side * 3, from = Rig.put(rig.of(B.chest), top);
    const a = Math.hypot(...Space.from(top, elbow)), b = Math.hypot(...Space.from(elbow, wrist));
    const way = Space.from(from, at), u = Space.unit(way), far = Math.min(a + b - 0.1, Math.max(Math.hypot(...way), 1));
    const along = Math.max(-a, Math.min(a, (a * a + far * far - b * b) / (2 * far)));
    const bends = Space.plus(Space.plus(from, u, along), Space.square(pole, u), Math.sqrt(a * a - along * along));
    rig.set(first, TwoBow.aimed([top, elbow], [from, bends]));
    rig.set(first + 1, TwoBow.aimed([elbow, wrist], [bends, at]));
    rig.set(first + 2, TwoBow.aimed([elbow, wrist], [bends, at]));
  }
  // The shortest turn that brings a length to another, and its beginning there.
  private static aimed([a, b]: readonly [V, V], [c, d]: readonly [V, V]): Moved {
    const u = Space.unit(Space.from(a, b)), v = Space.unit(Space.from(c, d)), n = Space.cross(u, v),
      cos = Space.dot(u, v), k = 1 / Math.max(1e-4, 1 + cos), [x, y, z] = n;
    const rows: V[] = [[cos + x * x * k, x * y * k - z, x * z * k + y], [x * y * k + z, cos + y * y * k, y * z * k - x],
      [x * z * k - y, y * z * k + x, cos + z * z * k]];
    return rows.flatMap((r, i) => [...r, c[i]! - Space.dot(r, a)]);
  }
}
