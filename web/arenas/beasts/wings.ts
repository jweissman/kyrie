import type { Hung } from '../figure/mesh';
import { Space, type V } from '../figure/space';
import { Coat, type Hide } from './hide';
import { Rig, type Moved } from './rig';

// A wing as it is told among a beast's measures. wing: how long one is; vane: how broad; wings: what it is made of.
export interface Winged { wing?: number; vane?: number; wings?: 'feather' | 'skin' }
// How a pair is held. up: how far its arms are lifted from level, and hand: how far its hands are besides; fold: how
// much of the way it is laid along the flank; raised: how far its arms are drawn up in their own plane, its hands
// then hanging from them, as they stand behind whoever goes upright.
export interface Spread { up: number; hand?: number; fold?: number; raised?: number }
// Where the left and right of a pair leave the body; the bones they hang on, two to a wing, from first on; how steep
// the back is that they are laid along; and tilt: how far that is stood up, for one who goes upright.
export interface Pair { root: V; first: number; lie?: number; tilt?: number }
// Of a pair that is never moved: what it hangs on, and how it is held for good. ink: the colour of its vanes.
interface Still { on: Hung['bones']; held: Spread; ink: number }
type At = readonly [ahead: number, out: number];
// Where one wing leaves the body, on which side, and how its arm and its hand have moved for good, where they have.
interface Side { root: V; side: -1 | 1; bone: number; moved?: readonly [Moved, Moved] }

// A pair of wings, for whatever body has them (DR-714): made spread, each in two lengths, its arm and its hand.
export class Wings {
  // The bones that no beast on four legs or on two has a use for.
  static readonly bone = 21;
  // Along a wing and behind its line, in parts of how long and how broad it is: the edge of its arm, and of its hand
  // from the wrist.
  private static readonly wrist = [0.1, 0.44] as const;
  private static readonly arm = [[0, 0], [0.1, 0.44], [-0.92, 0.46], [-0.8, 0.24], [-0.9, 0.02]] as const;
  private static readonly hands = {
    feather: [[0.1, 0.44], [0.06, 0.72], [-0.34, 1], [-0.38, 0.9], [-0.62, 0.92], [-0.6, 0.79], [-0.84, 0.76],
      [-0.76, 0.64], [-0.97, 0.58], [-0.92, 0.45]],
    skin: [[0.1, 0.44], [0.06, 0.66], [-0.3, 1], [-0.44, 0.78], [-0.98, 0.84], [-0.72, 0.62], [-1.08, 0.5]] } as const;
  constructor(private readonly hide: Hide, pair: Pair, private readonly m: Winged, private readonly still?: Still) {
    for (const side of m.wing ? [-1, 1] as const : []) {
      this.one({ root: pair.root, side, bone: pair.first + (side < 0 ? 0 : 2),
        moved: still && Wings.moved(pair, m, still.held, side) });
    }
  }
  // A place on its arm, or on its hand.
  private at({ root: [x, y, z], side, moved }: Side, part: 0 | 1, [ahead, out]: At, up = 0): V {
    const { wing = 0, vane = 0 } = this.m, at: V = [x + ahead * vane, side * (y + out * wing), z + up * wing];
    return moved ? Rig.put(moved[part], at) : at;
  }
  private one(one: Side): void {
    const { hide, still, m: { wing = 0, wings } } = this, { arm, hands, wrist } = Wings, { bone } = one;
    const skin = wings === 'skin', thick = wing * 0.012;
    const hand = hands[skin ? 'skin' : 'feather'], ink = still?.ink ?? (skin ? Coat.bare : Coat.hide);
    const on = still?.on ?? [bone], far = still?.on ?? [bone + 1], edge = still && !skin ? still.ink : Coat.hide;
    hide.flap(arm.map(at => this.at(one, 0, at)), [on], { ink, thick, dark: 0.92 });
    hide.flap(hand.map(at => this.at(one, 1, at)), [far], { ink, thick, dark: skin ? 0.92 : 0.8 });
    // The bone that it is spread by, which gives it an edge that is seen from before.
    hide.tube([{ at: this.at(one, 0, [0, 0]), w: wing * 0.05, on },
      { at: this.at(one, 0, wrist), w: wing * 0.035, on: still?.on ?? [bone, bone + 1, 0.5] },
      { at: this.at(one, 1, hand[1]), w: wing * 0.022, on: far }], { sides: 3, ink: edge });
    for (const at of skin ? [hand[2], hand[4]] : []) {
      hide.spike(this.at(one, 1, wrist), this.at(one, 1, at, 0.012), { w: wing * 0.018, on: far, ink: edge });
    }
  }
  // Both, held so, on a body that has so moved.
  static hold(rig: Rig, on: Moved, pair: Pair, [m, held]: readonly [Winged, Spread]): void {
    for (const side of m.wing ? [-1, 1] as const : []) {
      for (const [i, moved] of this.moved(pair, m, held, side).entries()) {
        rig.set(pair.first + (side < 0 ? 0 : 2) + i, Rig.then(on, moved));
      }
    }
  }
  // How the arm and the hand of one have moved.
  private static moved({ root, lie = 0, tilt = 0 }: Pair, { wing = 0, vane = 0 }: Winged,
    { up, hand = 0, fold = 0, raised = 0 }: Spread, side: -1 | 1): readonly [Moved, Moved] {
    const at: V = [root[0], root[1] * side, root[2]], [ahead, out] = this.wrist;
    const wrist: V = [at[0] + ahead * vane, at[1] + side * out * wing, at[2]];
    const arm = Rig.then(Rig.turned(at, { lift: tilt }), Rig.turned(at, { over: side * up, aside: -side * raised }));
    const far = Rig.then(arm, Rig.turned(wrist, { over: side * hand, aside: side * raised * 2.1 }));
    // Laid along the flank: its arm stands down it from the shoulder, and its hand lies back from there to the tail,
    // with its feathers' ends up.
    const down = Rig.then(Rig.turned(at, { lift: lie * 0.3 }),
      this.laid(at, at, [[0.9, 0, 0.06], [0.1, side * 0.16, -0.5], [0, side, 0.16]], side)), to = Rig.put(down, wrist);
    const along = Rig.then(Rig.turned(to, { lift: lie }), this.laid(wrist, to,
      [[0.1, side * 0.12, -0.44], [-0.94, side * -0.05, 0.04], [0.05, side, 0.1]], side));
    return [this.between(arm, down, fold), this.between(far, along, fold)];
  }
  // What takes one place to another, and the three ways from it, ahead, out and up, to others.
  private static laid(from: V, to: V, [ahead, out, up]: readonly [V, V, V], side: number): Moved {
    return [0, 1, 2].flatMap(i => {
      const row: V = [ahead[i]!, out[i]! * side, up[i]!];
      return [...row, to[i]! - Space.dot(row, from)];
    });
  }
  private static between(a: Moved, b: Moved, by: number): Moved { return a.map((n, i) => n + (b[i]! - n) * by); }
}
