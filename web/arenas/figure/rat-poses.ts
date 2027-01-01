import type { Body } from '../arena-painter';
import { Bones } from './bones';
import type { Played } from './played';
import type { Between, Poses } from './poses';
import { RatBone, RatMesh } from './rat-mesh';
import type { V } from './space';

// How a part has moved: three rows of four, as a bone's are (Bones).
type Moved = readonly number[];
// How it holds itself. root: how all of it is moved. back: how far its back bends, its haunches and its shoulders each
// so much; head: how far it lifts that. sway: how far its tail goes to either side, and when. legs: how far each is
// swung forward.
interface Held { root?: Moved; back: number; head: number; sway: readonly [number, number]; legs: readonly number[] }

// A rat as it goes: it runs in bounds, its back bending and its tail after it; it stands and smells the air; struck, it
// shrinks back and comes on again; and dead it lies on its side.
export class RatPoses implements Played {
  private static readonly moments = { run: 12, still: 8, fall: 6 } as const;
  // How many squares it covers in a bound, and in how many seconds it has smelt about.
  private static readonly bound = 1.25;
  private static readonly smells = 2.6;
  // By what part of being hurt it has shrunk as far back as it will.
  private static readonly shrinks = 0.22;
  constructor(private readonly poses: Poses) {}
  async ready(wait: () => Promise<unknown>): Promise<void> {
    for (const [pace, lies, hurt] of [[1, 0, 0], [0, 0, 0.5], [0, 1, 0]] as const) {
      await wait();
      this.pose({ of: 'rat', facing: 0, gone: 0, pace, lies, hurt }, 0);
    }
  }
  pose({ gone, pace, hurt = 0, lies = 0 }: Body, seconds: number): Between {
    const { poses } = this, { moments, run, still, falls, hurts, shrinks } = RatPoses;
    if (lies) { return poses.through('rat fall', [moments.fall, lies], falls); }
    const goes = pace ? poses.round('rat run', [moments.run, gone / RatPoses.bound], run)
      : poses.round('rat still', [moments.still, seconds / RatPoses.smells], still);
    if (hurt <= 0 || hurt >= 1) { return goes; }
    // Whatever it was at, it goes so far from that to this, quickly, and comes slowly back.
    const u = hurt < shrinks ? hurt / shrinks : (1 - hurt) / (1 - shrinks);
    return [goes[goes[2] < 0.5 ? 0 : 1], poses.round('rat hurt', [1, 0], hurts)[0], u * u * (3 - 2 * u)];
  }
  private static run(this: void, part: number): Float32Array {
    const t = part * 2 * Math.PI, s = Math.sin(t), { body, turned } = RatPoses;
    const up = 0.3 + 2 * Math.max(0, Math.sin(t + 0.9));
    return body({ root: turned([0, 0, 0], {}, [0, 0, up]), back: 0.2 * s, head: -0.14 * s, sway: [0.3, t],
      legs: [t, t + 0.5, t + 2.7, t + 3.2].map(at => 0.95 * Math.sin(at)) });
  }
  private static still(this: void, part: number): Float32Array {
    const t = part * 2 * Math.PI;
    return RatPoses.body({ back: 0.02 * Math.sin(t), head: 0.1 + 0.1 * Math.sin(t) * Math.cos(2 * t),
      sway: [0.1, t], legs: [0, 0, 0, 0] });
  }
  // Back on its haunches, its head down and its tail up and aside.
  private static hurts(this: void): Float32Array {
    return RatPoses.body({ root: RatPoses.turned([-6, 0, 0], { aside: 0.3 }, [-7, 0, 2.6]), back: -0.2, head: -0.35,
      sway: [0.55, 1.2], legs: [0.5, 0.35, 0.75, 0.6] });
  }
  private static falls(this: void, part: number): Float32Array {
    const root = RatPoses.turned([0, 0, 8], { over: part * 1.4 }, [0, 0, 1.2 * part]);
    return RatPoses.body({ root, back: -0.06 * part, head: -0.2 * part, sway: [0.16 * part, 1],
      legs: [-0.5, -0.3, 0.6, 0.35].map(n => n * part) });
  }
  private static body({ root = RatPoses.turned([0, 0, 0], {}), back, head, sway: [wide, t],
    legs }: Held): Float32Array {
    const { turned, then } = RatPoses, out = new Float32Array(Bones.wide);
    const rump = then(root, turned([-3, 0, 9], { lift: -back })), fore = then(root, turned([-3, 0, 9], { lift: back }));
    out.set(rump, RatBone.rump * 12);
    out.set(fore, RatBone.fore * 12);
    out.set(then(fore, turned([13, 0, 8], { lift: head })), RatBone.head * 12);
    let last = rump;
    for (let i = 0; i < 4; i++) {
      last = then(last, turned([-20 - 8 * i, 0, 6 - i], { aside: wide * Math.sin(t - 0.8 * i), lift: i ? 0 : back }));
      out.set(last, (RatBone.tail + i) * 12);
    }
    for (const [i, at] of RatMesh.legs.entries()) {
      out.set(then(i < 2 ? rump : fore, turned(at, { lift: legs[i]! })), (RatBone.leg + i) * 12);
    }
    return out;
  }
  // Turned about a place: its front lifted, or brought aside, or all of it rolled over; and then moved.
  private static turned(this: void, [x, y, z]: V, { lift = 0, aside = 0, over = 0 }:
  { lift?: number; aside?: number; over?: number }, [dx, dy, dz]: V = [0, 0, 0]): Moved {
    const [a, b, c, d, e, f] = [lift, aside, over].flatMap(n => [Math.cos(n), Math.sin(n)]) as
      [number, number, number, number, number, number];
    const rows: V[] = [[a * c, -d * e - b * c * f, d * f - b * c * e], [a * d, c * e - b * d * f, -c * f - b * d * e],
      [b, a * f, a * e]];
    const to = [x + dx, y + dy, z + dz];
    return rows.flatMap((r, i) => [...r, to[i]! - r[0] * x - r[1] * y - r[2] * z]);
  }
  // Moved as the second is, and then with the first.
  private static then(this: void, a: Moved, b: Moved): Moved {
    return Array.from({ length: 12 }, (_, n) => {
      const row = Math.floor(n / 4) * 4, k = n % 4;
      return a[row]! * b[k]! + a[row + 1]! * b[k + 4]! + a[row + 2]! * b[k + 8]! + (k === 3 ? a[row + 3]! : 0);
    });
  }
}
