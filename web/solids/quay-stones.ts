import { quay } from './quay-measures';
import type { U, V } from './solid-types';
import type { Solids } from './solids';

// The stone of a bay of a quay: its edge and the wall under that, the paving, and the store's front with its arch.
export class QuayStones {
  constructor(private readonly of: Solids) {}
  put(): void { this.edge(); this.paved(); this.walls(); this.cores(); this.arch(); this.within(); }
  // Along a course, each stone as long as it happens to be.
  private row(from: number, to: number, [least, most]: U, put: (a: number, b: number) => void): void {
    for (let x = from; x < to;) {
      let next = x + this.of.chance.of(least, most);
      if (to - next < least * 0.7) { next = to; }
      put(x, next);
      x = next;
    }
  }
  // Nothing was ever set quite level.
  static tilted({ chance }: Solids, by: number): readonly [V, V, V] {
    const [a, b, c] = [chance.of(-by, by), chance.of(-by, by), chance.of(-by, by)];
    return [[1, c, a], [-c, 1, b], [-a, -b, 1]];
  }
  private edge(): void {
    const { of, of: { chance: r } } = this, { from, to, edge } = quay, joint = 0.018;
    of.piece({ at: [(from + to) / 2, edge - 0.95, -1.9], half: [(to - from) / 2, 0.68, 1.75], stuff: 'dirt', round: 0,
      shade: 0.5 });
    for (let k = 0; k < 6; k++) {
      const top = -0.36 - k * 0.52;
      this.row(from + r.of(-0.5, 0), to, [0.85, 1.6], (a, b) => {
        of.piece({ at: [(a + b) / 2, edge - 0.3 + 0.03 * k + r.of(-0.02, 0.02), top - 0.26],
          half: [(b - a) / 2 - joint, 0.32, 0.26 - joint], round: 0.055, rough: 0.03, stuff: 'wet',
          shade: r.of(0.82, 1.14) });
      });
    }
    // The great worn stones along its top.
    this.row(from, to, [1.5, 2.3], (a, b) => {
      of.piece({ at: [(a + b) / 2, edge - 0.42 + r.of(-0.02, 0.02), -0.18 + r.of(-0.012, 0.01)],
        half: [(b - a) / 2 - 0.014, 0.5, 0.19], round: 0.075, rough: 0.028, fine: 0.36, stuff: 'wet',
        shade: r.of(1.05, 1.25), ways: QuayStones.tilted(of, 0.006) });
    });
  }
  private paved(): void {
    const { of, of: { chance: r } } = this, { from, to, edge } = quay, end = edge - 0.92;
    of.piece({ at: [(from + to) / 2, end / 2 + 0.2, -0.3], half: [(to - from) / 2, end / 2, 0.245], stuff: 'dirt',
      round: 0, shade: 0.8 });
    for (let y = 0.3; y < end - 0.05;) {
      let deep = r.of(0.8, 1.45);
      if (end - y - deep < 0.6) { deep = end - y; }
      const middle = y + deep / 2, half = deep / 2;
      this.row(from + r.of(-1.2, 0), to, [0.95, 2.5], (a, b) => {
        of.piece({ at: [(a + b) / 2, middle + r.of(-0.012, 0.012), -0.11 + r.of(-0.022, 0.014)],
          half: [(b - a) / 2 - r.of(0.012, 0.026), half - r.of(0.012, 0.03), 0.1], round: 0.05, rough: 0.024,
          fine: 0.8, stuff: 'paving', shade: r.of(0.84, 1.14), ways: QuayStones.tilted(of, 0.01) });
      });
      y += deep;
    }
  }
  private static readonly courses = { low: [0.56, 0.4, 0.5, 0.34, 0.52, 0.44, 0.38, 0.46],
    high: [0.5, 0.4, 0.56, 0.36, 0.5] } as const;
  // How far the outside of the arch's ring is from its middle.
  private static readonly ring = quay.mouth.half + 0.44;
  private walls(): void {
    const { from, to, wall, loft, up, mouth: { x, half, spring } } = quay;
    const { ring, courses: { low, high } } = QuayStones;
    for (const [rows, y, foot] of [[low, wall, 0], [high, loft, up]] as const) {
      let z = foot;
      for (const [k, tall] of rows.entries()) {
        const over = z + tall / 2 - spring, start = from - k % 2 * 0.4;
        const open = foot ? 0 : over < 0 ? half : Math.sqrt(Math.max(0, ring * ring - over * over));
        for (const [a, b] of open ? [[start, x - open], [x + open, to]] as const : [[start, to]] as const) {
          this.row(a, b, [0.45, 1.5], this.stone.bind(this, [y, z, tall]));
        }
        z += tall;
      }
    }
  }
  // What the stones are laid before, and is seen dark between them.
  private cores(): void {
    const { from, to, wall, loft, up, mouth: { x, half, spring } } = quay, { ring } = QuayStones, top = 3.7;
    this.core([from, x - half - 0.05], [0, top], wall); this.core([x + half + 0.05, to], [0, top], wall);
    this.core([from, to], [up, up + 2.4], loft);
    for (let i = 0; i < 8; i++) {
      const [a, b] = [ring * (i / 4 - 1), ring * ((i + 1) / 4 - 1)], near = Math.min(Math.abs(a), Math.abs(b));
      this.core([x + a, x + b], [spring + Math.sqrt(Math.max(0, (half + 0.12) ** 2 - near * near)), top], wall);
    }
  }
  private core([a, b]: U, [low, high]: U, y: number): void {
    this.of.piece({ at: [(a + b) / 2, y - 0.3, (low + high) / 2], half: [(b - a) / 2, 0.2, (high - low) / 2],
      stuff: 'dirt', round: 0, shade: 1.1 });
  }
  // One stone of a wall, or three small ones in its place.
  private stone([y, z, tall]: V, a: number, b: number): void {
    const { of: { chance: r } } = this;
    if (tall <= 0.45 || r.next() > 0.28) { this.one(y, [a, b], [z, z + tall]); return; }
    const middle = z + tall * r.of(0.42, 0.6), c = a + (b - a) * r.of(0.35, 0.65);
    this.one(y, [a, b], [z, middle]); this.one(y, [a, c], [middle, z + tall]); this.one(y, [c, b], [middle, z + tall]);
  }
  private one(y: number, [a, b]: U, [low, high]: U): void {
    const { of, of: { chance: r } } = this;
    of.piece({ at: [(a + b) / 2, y - 0.22 + r.of(-0.04, 0.03), (low + high) / 2],
      half: [(b - a) / 2 - r.of(0.01, 0.022), 0.24, (high - low) / 2 - r.of(0.01, 0.02)], round: 0.07, rough: 0.036,
      fine: 0.75, stuff: 'wall', shade: r.of(0.78, 1.12), ways: QuayStones.tilted(of, 0.012) });
  }
  private arch(): void {
    const { of, of: { chance: r } } = this, { wall, mouth: { x, half, spring } } = quay, many = 11, far = half + 0.22;
    for (let i = 0; i < many; i++) {
      const turn = (i + 0.5) / many * Math.PI, [c, s] = [Math.cos(turn), Math.sin(turn)];
      of.piece({ at: [x + c * far, wall - 0.26, spring + s * far],
        half: [Math.PI * far / many / 2 * 1.06 - 0.012, 0.36, 0.225], ways: [[-s, 0, c], [0, 1, 0], [c, 0, s]],
        taper: -0.12, round: 0.04, rough: 0.014, stuff: 'wall', shade: r.of(1.02, 1.22) });
    }
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const wide = k % 2 ? 0.28 : 0.42;
        of.piece({ at: [x + side * (half + wide - 0.02), wall - 0.25, (k + 0.5) * spring / 3],
          half: [wide - 0.01, 0.35, spring / 6 - 0.012], round: 0.045, rough: 0.016, stuff: 'wall',
          shade: r.of(1.02, 1.2) });
      }
    }
  }
  // The store behind it: its sides, its back and the boards over it.
  private within(): void {
    const { of } = this, { wall, mouth: { x, half } } = quay, back = 0.5, middle = (wall + back) / 2 - 0.3;
    const deep = (wall - back) / 2 - 0.25, look = { round: 0, shade: 0.7 } as const;
    for (const side of [-1, 1]) {
      of.piece({ at: [x + side * (half + 0.75), middle, 1.8], half: [0.5, deep, 1.8], stuff: 'wall', ...look });
    }
    of.piece({ at: [x, back - 0.2, 1.8], half: [half + 1.2, 0.3, 1.8], stuff: 'wall', ...look });
    of.piece({ at: [x, middle, 3.45], half: [half + 1.2, deep, 0.25], stuff: 'wood', ...look });
  }
}
