import type { Jointed } from '../figure/jointed';
import { FourBone as B, type FourFrame } from './four-frame';
import { Rig, type Moved, type Step } from './rig';
import { Wings, type Spread } from './wings';

// How it holds itself at a moment. bend: how far its haunches come under it; neck, nape, head, jaw: how far each is
// lifted; look: how far its head is turned aside; tail: how far that is lifted and swung; steps: its feet, as they
// stand
// from where they are at rest.
interface Held { root?: Moved; bend?: number; neck?: number; nape?: number; head?: number; jaw?: number; look?: number;
  tail?: readonly [lift: number, aside: number, when?: number]; steps: readonly Step[]; wings?: Spread }
type At = readonly [ahead: number, up: number, tip?: number, out?: number];

// A beast on four legs as it stands, goes, runs, strikes, shrinks back and falls.
export class FourPoses {
  constructor(private readonly to: FourFrame) {}
  get joints(): Jointed { return this.to.joints; }
  // How many squares it covers in one round of its legs, walking and running.
  get strides(): readonly [walk: number, run: number] {
    const { high, long } = this.to.m;
    return [high * 0.0105, (high * 1.5 + long * 0.9) / 100];
  }
  private row({ root = Rig.still, bend = 0, neck = 0, nape = 0, head = 0, jaw = 0, look = 0,
    tail: [lift, aside, when = 0] = [0, 0],
    steps, wings = { up: 0, fold: 1 } }: Held): Float32Array {
    const rig = new Rig(), { to } = this, { back } = to;
    rig.hang(B.rump, root, back, { lift: bend });
    rig.hang(B.chest, root, back, { lift: -bend * 0.6 });
    rig.hang(B.neck, B.chest, to.neck, { lift: neck, aside: look * 0.3 });
    rig.hang(B.nape, B.neck, to.nape, { lift: nape, aside: look * 0.3 });
    rig.hang(B.head, B.nape, to.skull, { lift: head, aside: look * 0.4 });
    rig.hang(B.jaw, B.head, to.skull, { lift: -jaw });
    for (let i = 0; i < 3; i++) {
      rig.hang(B.tail + i, i ? B.tail + i - 1 : B.rump, to.tail[i]!,
        { lift: -lift * (i ? 0.5 : 1), aside: aside * Math.sin(when - i * 0.9) });
    }
    for (const [i, limb] of to.limbs.entries()) { rig.reach(limb, rig.of(i < 2 ? B.rump : B.chest), steps[i]!); }
    Wings.hold(rig, rig.of(B.chest), to.wing, [to.m, wings]);
    return rig.rows;
  }
  // Its feet, each so far ahead of where it is at rest, so high, and tipped so far.
  private feet(all: readonly At[]): Step[] {
    return all.map(([ahead, up, tip = 0, out = 0],
      i) => ({ at: [this.to.limbs[i]!.places[3][0] + ahead, up], tip, out }));
  }
  private moved(lift: number, [ahead, up]: readonly [number, number], over = 0): Moved {
    return Rig.turned(this.to.back, { lift, over }, [ahead, 0, up]);
  }
  // A foot so far through its round: on the floor for the part of it that is told, going back; and then brought
  // forward.
  private static goes(at: number, [stands, far, high, lean]: readonly [number, number, number, number],
    hind: boolean): At {
    const t = ((at % 1) + 1) % 1;
    if (t < stands) {
      const u = t / stands;
      return [far * (0.5 - u), 0, lean * (0.5 - u)];
    }
    const u = (t - stands) / (1 - stands), s = Math.sin(Math.PI * u), ease = u * u * (3 - 2 * u);
    return [far * (ease - 0.5), high * s, hind ? -0.75 * s * (1 - u * 0.6) + lean * (u - 0.5)
      : -1.25 * s * (1 - u) ** 0.5 + lean * (u - 0.5)];
  }
  // How far the last length of its leg leans over its foot from first to last: a hoof stands on its point, and a paw
  // lies.
  private get lean(): number { return this.to.m.foot === 'hoof' ? 0.8 : 0.45; }
  walk(part: number): Float32Array {
    const { high } = this.to.m, t = part * 2 * Math.PI, far = this.strides[0] * 100 * 0.64;
    const steps = [0, 0.5, 0.25,
      0.75].map((off, i) => FourPoses.goes(part - off, [0.64, far, high * 0.1, this.lean * 0.5], i < 2));
    return this.row({ root: this.moved(0.012 * Math.sin(2 * t), [0, high * 0.012 * Math.sin(2 * t + 1) - high * 0.012],
      0.025 * Math.sin(t)),
      neck: 0.05 * Math.sin(2 * t), head: -0.04 * Math.sin(2 * t), tail: [0, 0.16, t], steps: this.feet(steps) });
  }
  // A gallop: gathered under itself, and then thrown out at full stretch.
  run(part: number): Float32Array {
    const { high } = this.to.m, t = part * 2 * Math.PI, far = this.strides[1] * 100 * 0.34, s = Math.sin(t - 0.5);
    const steps = [0, 0.1, 0.48,
      0.58].map((off, i) => FourPoses.goes(part - off, [0.34, far, high * 0.24, this.lean], i < 2));
    return this.row({ root: this.moved(0.1 * Math.sin(t - 1.3), [0, high * (0.05 * Math.sin(2 * t + 0.6) - 0.02)]),
      bend: 0.17 * s,
      neck: -0.16 - 0.1 * s, nape: -0.05, head: 0.14 + 0.06 * s, tail: [0.35 + 0.15 * s, 0.1, t],
        steps: this.feet(steps), wings: { up: 0.2 + 0.75 * s, hand: 0.45 * Math.sin(t - 1.4) } });
  }
  still(part: number): Float32Array {
    const { high } = this.to.m, t = part * 2 * Math.PI, c = Math.sin(t);
    return this.row({ root: this.moved(0.006 * c, [0, high * 0.006 * c]), neck: 0.02 * c, head: 0.03 * Math.sin(2 * t),
      look: 0.16 * Math.sin(t) ** 3,
      tail: [0, 0.14, t], steps: this.feet([[-high * 0.04, 0], [high * 0.05, 0], [high * 0.03, 0],
        [-high * 0.03, 0]]) });
  }
  // From 0 to 1: drawn back at a third of it, home at a half, and then itself again.
  private static blown(part: number): readonly [back: number, home: number] {
    return [Rig.eased(part, 0, 0.3) * (1 - Rig.eased(part, 0.32, 0.5)),
      Rig.eased(part, 0.34, 0.5) * (1 - Rig.eased(part, 0.62, 1))];
  }
  strike(part: number): Float32Array {
    const { high, deep, blow } = this.to.m, [back, home] = FourPoses.blown(part);
    if (blow === 'kick' || blow === 'claw') { return this.rears(blow === 'kick', back, home); }
    const gore = blow === 'gore', ahead = -0.16 * back + 0.24 * home;
    const neck = gore ? { neck: -0.55 * back + 0.05 * home, nape: -0.35 * back + 0.25 * home,
      head: -0.35 * back + 0.35 * home }
      : { neck: 0.12 * back - 0.32 * home, nape: -0.1 * home, head: 0.25 * home,
        jaw: 0.5 * back + 0.35 * Math.max(0, home - 0.7) };
    return this.row({ root: this.moved(0.03 * home - 0.05 * back, [high * ahead, -deep * 0.14 * back]),
      bend: 0.1 * back - 0.05 * home, ...neck, tail: [0.3 * home, 0.1, 1],
      wings: FourPoses.lifted(Math.max(back, home)),
        steps: this.feet([[-3, 0], [3, 0], [2 + high * 0.3 * home, 0], [-2 + high * 0.3 * home, 0]]) });
  }
  // Up on its haunches, and down with both its feet, or with one.
  private rears(both: boolean, back: number, home: number): Float32Array {
    const { high } = this.to.m, up = Math.max(back, home * (both ? 0.25 : 0.5)), tall = both ? 0.62 : 0.42,
      lifts = (both ? 0.55 : 0.34) * up;
    const [left, right] = [both ? 0.8 : 0,
      1].map((own): At => [high * (own ? 0.05 + 0.5 * home : 0.1 + 0.1 * back), high * (lifts + own * 0.4 * back),
      -0.9 * back * (own ? 1 : 0.7) + 0.5 * home * own]);
    return this.row({ root: this.moved(tall * up, [high * (-0.1 * back + 0.14 * home), high * tall * 0.24 * up]),
      bend: 0.12 * up,
      neck: -0.2 * up, head: -0.25 * up, jaw: both ? 0.1 * back : 0.45 * home, tail: [0.2 * up, 0.1, 1],
      wings: FourPoses.lifted(up), steps: this.feet([[high * 0.14 * up, 0], [high * 0.2 * up, 0], left!, right!]) });
  }
  // Its wings so far opened from its sides.
  private static lifted(by: number): Spread { return { up: 0.8 * by, hand: -0.2 * by, fold: 1 - by }; }
  hurt(): Float32Array {
    const { high } = this.to.m;
    return this.row({ wings: FourPoses.lifted(0.5), root: this.moved(-0.05, [-high * 0.13, -high * 0.07], 0.06),
      bend: 0.12, neck: 0.25, nape: -0.1,
      head: -0.3, look: 0.5, tail: [-0.5, 0.2, 1],
      steps: this.feet([[-2, 0], [2, 0], [2, 0], [-4, high * 0.05, -0.3]]) });
  }
  // It has run its head against something: down upon its breast with its forelegs apart and its haunches up, its head
  // hung to the floor and shaken slowly, twice and a half; and then it gets up.
  dazed(part: number): Float32Array {
    const { high } = this.to.m, down = Rig.eased(part, 0, 0.08) * (1 - Rig.eased(part, 0.86, 1));
    const shakes = Math.sin(part * 5 * Math.PI) * down;
    return this.row({ root: this.moved(-0.26 * down, [0, -high * 0.15 * down], 0.05 * shakes), bend: -0.08 * down,
      neck: -0.14 * down, nape: -0.02 * down, head: 0.14 * down, jaw: 0.1 * down, look: shakes,
      tail: [-0.5 * down, 0.1, 1], steps: this.feet([[-high * 0.06 * down, 0], [high * 0.04 * down, 0],
        [high * 0.34 * down, 0, 0, 0.3 * down], [high * 0.28 * down, 0, 0, -0.3 * down]]) });
  }
  // Its legs go from under it, and it comes down on its side.
  falls(part: number): Float32Array {
    const { m: { high, girth }, back } = this.to, down = Math.min(1, part / 0.45),
      over = Math.max(0, (part - 0.3) / 0.7) ** 1.5;
    const lie = (girth * 0.5 - back[2]) * Math.max(over, 0) - high * 0.2 * down * (1 - over);
    const root = this.moved(-0.12 * down * (1 - over), [0, lie], 1.42 * over);
    const at: At[] = [[-high * 0.5, high * 0.3, -0.9], [-high * 0.3, high * 0.24, -0.7],
      [high * 0.42, high * 0.3, 0.7], [high * 0.26, high * 0.2, 0.3]];
    const loose = this.feet(at.map(([x, z, tip = 0]): At => [x * over, z * over, tip * over]));
    // Lying, its legs are told from its own side, which the floor is now.
    const steps = loose.map((s, i): Step => {
      const [x, side, z] = Rig.put(root, [s.at[0], this.to.limbs[i]!.places[3][1], s.at[1]]);
      return over ? { ...s, at: [x, z], side } : s;
    });
    return this.row({ wings: FourPoses.lifted(0.45 * down), root,
      neck: -0.5 * down * (1 - over) - this.to.m.rise * 0.5 * over, nape: 0.1 * over,
      head: 0.25 * over, jaw: 0.12 * over, tail: [-0.3 * over, 0.2, 1], steps });
  }
}
