import type { Finish, U, V } from './solid-types';
import type { Solids } from './solids';

// How a wall is laid: how long its stones are, by how much each stands out or back, how round and how rough they are
// and of what; how many of the tall ones are three small ones instead; and the arches that go through it.
export interface Laying { long: U; out: U; look: Finish; parted?: number; arches?: readonly Arch[] }
// An arch: its middle, half its width, and how high it springs from; over: how far from its middle the wall begins.
export interface Arch { x: number; half: number; spring: number; over: number }

// Stones laid by hand, one by one: along a course, up a wall, and round an arch.
export class Masonry {
  constructor(private readonly of: Solids) {}
  // Nothing was ever set quite level.
  static tilted({ chance }: Solids, by: number): readonly [V, V, V] {
    const [a, b, c] = [chance.of(-by, by), chance.of(-by, by), chance.of(-by, by)];
    return [[1, c, a], [-c, 1, b], [-a, -b, 1]];
  }
  // Along a course, each stone as long as it happens to be.
  row(from: number, to: number, [least, most]: U, put: (a: number, b: number) => void): void {
    for (let x = from; x < to;) {
      let next = x + this.of.chance.of(least, most);
      if (to - next < least * 0.7) { next = to; }
      put(x, next);
      x = next;
    }
  }
  // A wall that looks south, course by course from its foot.
  wall([from, to]: U, [y, foot]: U, courses: readonly number[], how: Laying): void {
    let z = foot;
    for (const [k, tall] of courses.entries()) {
      for (const [a, b] of Masonry.beside(from - k % 2 * 0.4, to, z + tall / 2, how.arches ?? [])) {
        this.row(a, b, how.long, this.stone.bind(this, how, [y, z, tall]));
      }
      z += tall;
    }
  }
  // What is left of a course beside the arches that it comes to, from the first of them to the last.
  private static beside(from: number, to: number, middle: number, arches: readonly Arch[]): readonly U[] {
    const all: U[] = [];
    let at = from;
    for (const { x, half, spring, over } of arches) {
      const open = middle < spring ? half : Math.sqrt(Math.max(0, over ** 2 - (middle - spring) ** 2));
      if (!open) { continue; }
      all.push([at, x - open]);
      at = x + open;
    }
    return [...all, [at, to]];
  }
  // One stone of a wall, or three small ones in its place.
  private stone(how: Laying, [y, z, tall]: V, a: number, b: number): void {
    const { of: { chance: r } } = this;
    if (tall <= 0.45 || !how.parted || r.next() > how.parted) { this.one(how, y, [a, b], [z, z + tall]); return; }
    const middle = z + tall * r.of(0.42, 0.6), c = a + (b - a) * r.of(0.35, 0.65);
    this.one(how, y, [a, b], [z, middle]); this.one(how, y, [a, c], [middle, z + tall]);
    this.one(how, y, [c, b], [middle, z + tall]);
  }
  private one({ out, look }: Laying, y: number, [a, b]: U, [low, high]: U): void {
    const { of, of: { chance: r } } = this;
    of.piece({ at: [(a + b) / 2, y - 0.22 + r.of(...out), (low + high) / 2],
      half: [(b - a) / 2 - r.of(0.01, 0.022), 0.24, (high - low) / 2 - r.of(0.01, 0.02)], ...look,
      shade: (look.shade ?? 1) * r.of(0.82, 1.14), ways: Masonry.tilted(of, 0.33 * (look.rough ?? 0.03)) });
  }
  // What stones are laid before, and is seen dark between them.
  core([a, b]: U, [low, high]: U, y: number): void {
    this.of.piece({ at: [(a + b) / 2, y - 0.3, (low + high) / 2], half: [(b - a) / 2, 0.2, (high - low) / 2],
      stuff: 'dirt', round: 0, shade: 1.1 });
  }
  // The dark behind a wall with an arch in it, as high as top.
  cores([from, to]: U, { x, half, spring, over }: Arch, top: number, y: number): void {
    this.core([from, x - half - 0.05], [0, top], y); this.core([x + half + 0.05, to], [0, top], y);
    for (let i = 0; i < 8; i++) {
      const [a, b] = [over * (i / 4 - 1), over * ((i + 1) / 4 - 1)], near = Math.min(Math.abs(a), Math.abs(b));
      const low = spring + Math.sqrt(Math.max(0, (half + 0.12) ** 2 - near * near));
      if (low < top) { this.core([x + a, x + b], [low, top], y); }
    }
  }
  // The ring of an arch, of so many stones, and those that it stands on.
  arch({ x, half, spring }: Arch, y: number, many: number, shade = 1): void {
    const { of, of: { chance: r } } = this, far = half + 0.22;
    for (let i = 0; i < many; i++) {
      const turn = (i + 0.5) / many * Math.PI, [c, s] = [Math.cos(turn), Math.sin(turn)];
      of.piece({ at: [x + c * far, y - 0.26, spring + s * far],
        half: [Math.PI * far / many / 2 * 1.06 - 0.012, 0.36, 0.225], ways: [[-s, 0, c], [0, 1, 0], [c, 0, s]],
        taper: -0.12, round: 0.04, rough: 0.014, stuff: 'wall', shade: shade * r.of(1.02, 1.22) });
    }
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const wide = k % 2 ? 0.28 : 0.42;
        of.piece({ at: [x + side * (half + wide - 0.02), y - 0.25, (k + 0.5) * spring / 3],
          half: [wide - 0.01, 0.35, spring / 6 - 0.012], round: 0.045, rough: 0.016, stuff: 'wall',
          shade: shade * r.of(1.02, 1.2) });
      }
    }
  }
}
