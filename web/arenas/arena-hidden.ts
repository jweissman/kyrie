import type { Point, StructureMass } from 'kyr-cartographer';
import { Extent } from '../built/extent';
import { ArenaEye } from './arena-eye';

// How much of something is to be seen, from 1, all of it, to 0; and how long it has been since it hid anybody.
interface Thinned { part: number; since: number }

// What stands between the eye and somebody is thinned for as long as it does, and comes back some while after: walking
// along a row of houses, one that was thin is thin still as the next begins to be, and nothing flickers.
export class ArenaHidden {
  // How long it takes to thin and to come back, and how long it waits before that, in milliseconds.
  private static readonly thins = 260;
  private static readonly comes = 800;
  private static readonly waits = 500;
  // Where about somebody it is asked, in squares: near enough that they see where they go; and further, of what is thin
  // already.
  private static readonly near: readonly Point[] = [[0, 0], [-1.6, 0], [1.6, 0], [0, -1.7], [0, 0.5]];
  private static readonly far: readonly Point[] = [...this.near, [-2.6, 0], [2.6, 0], [0, -2.8], [0, 1]];
  // And of the ground, which is opened about them alone.
  private static readonly under: readonly Point[] = [[0, 0], [-0.3, 0], [0.3, 0], [0, -1]];
  private readonly all: readonly { mass: StructureMass; box: readonly [number, number, number, number] }[];
  private readonly thin = new Map<number, Thinned>();
  constructor(masses: readonly StructureMass[], private readonly up: number) {
    this.all = masses.map(mass => {
      const [left, right] = Extent.of(mass.outline.map(p => p[0]));
      const [top, bottom] = Extent.of(mass.outline.map(p => p[1]));
      return { mass, box: [left, top, right, bottom] };
    });
  }
  // How much of each that is less than whole is left, so many milliseconds on. by: whoever is not to be hidden.
  left(by: readonly Point[], ms: number): ReadonlyMap<number, number> {
    const out = new Map<number, number>();
    for (const [i, one] of this.all.entries()) {
      const was = this.thin.get(i), { near, far, under } = ArenaHidden;
      const about = one.mass.ground ? under : was ? far : near;
      const hides = by.some(([x, y]) => one.box[3] > y + 0.3 && about.some(([a, b]) =>
        this.hides(one, x + a, y + b)));
      const now = ArenaHidden.next(was, hides, ms);
      if (now) { this.thin.set(i, now); out.set(i, now.part); } else { this.thin.delete(i); }
    }
    return out;
  }
  // Whether anything of it is on its way to be thin, or back.
  get more(): boolean { return [...this.thin.values()].some(t => t.since > 0 || t.part > 0); }
  // The next of it, so many milliseconds on; nothing once it is whole again.
  static next(was: Thinned | undefined, hides: boolean, ms: number): Thinned | undefined {
    const { thins, comes, waits } = ArenaHidden;
    if (hides) { return { part: Math.max(0, (was?.part ?? 1) - ms / thins), since: 0 }; }
    if (!was) { return undefined; }
    const since = was.since + ms, part = since > waits ? was.part + ms / comes : was.part;
    return part < 1 ? { part, since } : undefined;
  }
  // Whether all of one is there, by its place among them.
  whole(i: number): boolean { return !this.thin.has(i); }
  // Whether a building that is not thinned stands before a place at some height on the page, told where that is at its
  // foot and at its top.
  stands(at: (up: number) => Point, over: number): boolean {
    return this.all.some(({ mass: { from, to, ground }, box: [l, t, r, b] }, i) => {
      if (ground || to < over + 0.5 || this.thin.has(i)) { return false; }
      const [x, y] = at(to), [fx, fy] = at(Math.max(from, over));
      return x >= l && x <= r && y >= t && y <= b || fx >= l && fx <= r && fy <= b && y >= b;
    });
  }
  // Whether it stands before a place on the floor that is stood on: some height of it, drawn so far up the page, is
  // there. What it is under that floor hides nothing of it.
  private hides({ mass: { from, to, roof }, box: [l, t, r, b] }: ArenaHidden['all'][number], x: number, y: number): boolean {
    const { rise } = ArenaEye, { up } = this, over = roof === 'flat' ? 0.5 : roof === 'spire' ? 6 : 1.6;
    return x >= l && x <= r && to > up + 0.5 && y + rise * (to + over - up) >= t
      && y + rise * Math.max(0, from - up) <= b;
  }
}
