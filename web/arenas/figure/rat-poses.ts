import type { Body } from '../arena-painter';
import type { Played } from './played';
import type { Chain, Jointed } from './jointed';
import type { Between, Poses } from './poses';
import { RatDeeds, type RatDeed } from './rat-deeds';
import { RatBone, RatMesh } from './rat-mesh';
import { RatRig, type Feet, type Held } from './rat-rig';
import type { V } from './space';

// A rat as it goes (OR-14320). It runs in bounds: its hind feet come down where its forefeet have been, its back bent
// like a bow, and throw it forward at its full length; its head is carried level and its tail streams after it. It
// stands and smells the air; draws itself together before a bite, and darts; is flung about by a blow, by the side that
// comes from; and dead it is tossed over and lies on its side.
export class RatPoses implements Played {
  private static readonly moments = { run: 16, still: 12, gathers: 7, bites: 20, springs: 16, front: 10, right: 10,
    left: 10, behind: 10, falls: 16 } as const;
  // How many squares it covers in a bound, and in how many seconds it has smelt about.
  static readonly bound = 1.25;
  private static readonly smells = 2.6;
  readonly joints = RatPoses.jointed;
  private static get jointed(): Jointed {
    const { leg, rump, fore, head, tail } = RatBone;
    return { trunk: { behind: rump, before: fore, round: 4.2 },
      limbs: RatMesh.legs.map((places, i): Chain =>
        ({ places, bones: [leg + i * 2, leg + i * 2 + 1], round: 1 })) as unknown as Jointed['limbs'],
      head: { places: [[13, 0, 8], [27, 0, 6.2]], bones: [head], round: 2 },
      tail: { places: [...RatMesh.tail.map(([x, z]): V => [x, 0, z]), [-52, 0, 2]],
        bones: [tail, tail + 1, tail + 2, tail + 3], round: 1 } };
  }
  constructor(private readonly poses: Poses) {}
  async ready(wait: () => Promise<unknown>): Promise<void> {
    const how = { of: 'rat', facing: 0, gone: 0, pace: 0 };
    for (const now of [{ pace: 1 }, {}, { gathers: 0.5 }, { bites: 0.5 }, { bites: 0.5, pace: 1 }, { lies: 1, from: 1 },
      { lies: 1, from: -1 }, ...[0, 1.57, 3.14, -1.57].map(from => ({ hurt: 0.3, from }))]) {
      await wait();
      this.pose({ ...how, ...now }, 0);
    }
  }
  pose(body: Body, seconds: number): Between {
    const { gone, pace, hurt = 0, lies = 0, from = 0, facing } = body, { poses } = this;
    // It is turned about as it falls, and so goes over by where the blow came from alone.
    if (lies) { return this.does('falls', lies, Math.sin(from) < 0); }
    const { moments, run, still, bound, smells } = RatPoses, goes = pace
      ? poses.round('rat run', [moments.run, gone / bound], run)
      : poses.round('rat still', [moments.still, seconds / smells], still);
    const bites = this.bites(body, goes);
    if (bites) { return bites; }
    if (hurt <= 0 || hurt >= 1) { return goes; }
    const off = Math.cos(from - facing), side = Math.sin(from - facing);
    return RatPoses.into(goes, hurt, [0.1, 0.55], off > 0.7 ? this.does('front', hurt)
      : off < -0.7 ? this.does('behind', hurt) : this.does('right', hurt, side < 0));
  }
  // The crouch before a bite, and that.
  private bites({ gathers = 0, bites = 0, pace }: Body, goes: Between): Between | undefined {
    if (bites) { return RatPoses.into(goes, bites, [0, 0.84], this.does(pace ? 'springs' : 'bites', bites)); }
    return gathers ? RatPoses.into(goes, gathers, [0.3, 1], this.does('gathers', gathers)) : undefined;
  }
  // From whatever it was at into a deed, by a part of it; and from another part of it on, back to what it is at then.
  private static into(goes: Between, part: number, [by, back]: readonly [number, number], deed: Between): Between {
    if (part >= by && part <= back) { return deed; }
    const [row, was] = [deed, goes].map(([a, b, t]) => t < 0.5 ? a : b) as [number, number];
    return part < by ? [was, row, part / by] : [row, was, (part - back) / (1 - back)];
  }
  // other: the same the other way about, as in a glass.
  private does(deed: RatDeed, part: number, other = false): Between {
    return this.poses.through(`rat ${deed}${other ? ' other' : ''}`, [RatPoses.moments[deed], part], at => {
      const now = RatDeeds.at(deed, at, RatRig.stands), when = at * 9;
      return RatRig.of(other ? { ...now, when, ...RatPoses.about(now) } : { ...now, when });
    });
  }
  private static about({ over, turn, aside, look, sway }: Held): Partial<Held> {
    return { over: -over, turn: -turn, aside: -aside, look: -look, sway: -sway };
  }
  // For how much of a bound a foot is down; in that time the floor goes by under it. Where each foot is set down, and
  // in what part of the bound.
  static readonly down = 0.13;
  private static readonly steps = [[0, 6], [0.035, 9], [0.47, 9], [0.53, 12]] as const;
  private static foot(this: void, part: number, behind: boolean): readonly [number, number] {
    const { down, bound } = RatPoses, far = down * bound * 100, u = ((part % 1) + 1) % 1;
    if (u < down) { return [-far * u / down, 0]; }
    // Left behind, and then brought forward high and quickly.
    const t = (u - down) / (1 - down), ease = t * t * (3 - 2 * t), late = Math.sin(Math.PI * Math.min(1, t * 1.9));
    return [-far * (1 - ease) - (behind ? 5 : 3) * late, (behind ? 8 : 9) * Math.sin(Math.PI * t) ** 0.8];
  }
  private static run(this: void, part: number): Float32Array {
    const { foot, steps } = RatPoses, t = part * 2 * Math.PI, arch = 0.14 - 0.38 * Math.cos(t - 1.9);
    const feet: Feet = steps.map(([from, ahead], i) => {
      const [on, up] = foot(part - from, i < 2);
      return [ahead + on, up];
    });
    return RatRig.of({ up: 5 * Math.sin(t - 0.45) ** 2, pitch: 0.15 * Math.cos(t - 1.2), arch, head: 0.04,
      tail: 9 + 3 * Math.sin(t - 2), sway: 0.3, when: t }, feet);
  }
  private static still(this: void, part: number): Float32Array {
    const t = part * 2 * Math.PI;
    return RatRig.of({ arch: 0.1 + 0.02 * Math.sin(t), head: 0.16 + 0.12 * Math.sin(t) * Math.cos(2 * t),
      look: 0.3 * Math.sin(t) ** 3, hind: 3, sway: 0.25, when: t });
  }
}
