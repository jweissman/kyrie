import { type Laying, Masonry } from './masonry';
import { quay } from './quay-measures';
import type { Sides } from './solid-types';
import type { Solids } from './solids';

// The stone of a bay of a quay: its edge and the wall under that, the paving, and the store's front with its arch.
export class QuayStones {
  // What is seen of any stone of it, from over the water: its front, its top, and its two ends in the joints. Its back
  // and its underside are not made.
  private static readonly seen: Sides = [[1, 1], [2, 1], [0, -1], [0, 1]];
  private readonly masonry: Masonry;
  constructor(private readonly of: Solids) { this.masonry = new Masonry(of); }
  put(): void { this.edge(); this.paved(); this.walls(); this.within(); }
  private edge(): void {
    const { of, of: { chance: r } } = this, { from, to, edge } = quay, joint = 0.018;
    of.piece({ at: [(from + to) / 2, edge - 0.95, -1.9], half: [(to - from) / 2, 0.68, 1.75], stuff: 'dirt', round: 0,
      shade: 0.5 });
    for (let k = 0; k < 5; k++) {
      const top = -0.36 - k * 0.52;
      this.masonry.row(from + r.of(-0.5, 0), to, [0.85, 1.6], (a, b) => {
        of.piece({ at: [(a + b) / 2, edge - 0.3 + 0.03 * k + r.of(-0.02, 0.02), top - 0.26],
          half: [(b - a) / 2 - joint, 0.32, 0.26 - joint], round: 0.055, rough: 0.03, stuff: 'wet',
          shown: QuayStones.seen, shade: r.of(0.82, 1.14) });
      });
    }
    // The great worn stones along its top.
    this.masonry.row(from, to, [1.5, 2.3], (a, b) => {
      of.piece({ at: [(a + b) / 2, edge - 0.42 + r.of(-0.02, 0.02), -0.18 + r.of(-0.012, 0.01)],
        half: [(b - a) / 2 - 0.014, 0.5, 0.19], round: 0.075, rough: 0.028, fine: 0.36, stuff: 'wet',
        shown: QuayStones.seen, shade: r.of(1.05, 1.25), ways: Masonry.tilted(of, 0.006) });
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
      this.masonry.row(from + r.of(-1.2, 0), to, [0.95, 2.5], (a, b) => {
        of.piece({ at: [(a + b) / 2, middle + r.of(-0.012, 0.012), -0.11 + r.of(-0.022, 0.014)],
          half: [(b - a) / 2 - r.of(0.012, 0.026), half - r.of(0.012, 0.03), 0.1], round: 0.05, rough: 0.024,
          fine: 0.8, stuff: 'paving', shown: QuayStones.seen, shade: r.of(0.84, 1.14),
          ways: Masonry.tilted(of, 0.01) });
      });
      y += deep;
    }
  }
  private static readonly courses = { low: [0.56, 0.4, 0.5, 0.34, 0.52, 0.44, 0.38, 0.46],
    high: [0.5, 0.4, 0.56, 0.36, 0.5] } as const;
  private static readonly rough: Laying = { long: [0.45, 1.5], out: [-0.04, 0.03], parted: 0.28,
    look: { stuff: 'wall', round: 0.07, rough: 0.036, fine: 0.75, shade: 0.97, shown: QuayStones.seen } };
  private walls(): void {
    const { masonry } = this, { from, to, wall, loft, up, mouth } = quay;
    const { rough, courses: { low, high } } = QuayStones;
    const arch = { ...mouth, over: mouth.half + 0.44 }, door = { ...quay.door, over: quay.door.half + 0.44 };
    masonry.wall([from, to], [wall, 0], low, { ...rough, arches: [door, arch] });
    masonry.wall([from, to], [loft, up], high, rough);
    masonry.cores([from, 1.8], door, 3.7, wall); masonry.cores([1.8, to], arch, 3.7, wall);
    masonry.core([from, to], [up, up + 2.4], loft);
    masonry.arch(arch, wall, 11); masonry.arch(door, wall, 7);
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
