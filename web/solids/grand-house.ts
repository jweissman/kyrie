import { grand } from './grand-measures';
import { Masonry } from './masonry';
import type { Line, U } from './solid-types';
import type { Solids } from './solids';

// The front of the king's house, across the end of his court, with the door that all of it leads to; and over its roof
// the old fortress, which is darker, rougher and much higher, and turned the same way.
export class GrandHouse {
  private static readonly roofed: Line = [[2.9, 0], [3.1, 0.1], [1.4, 1.9], [0.25, 3.3], [0, 3.5]];
  private readonly masonry: Masonry;
  constructor(private readonly of: Solids) { this.masonry = new Masonry(of); }
  put(): void { this.front(); this.door(); this.bays(); this.roof(); this.fortress(); }
  private front(): void {
    const { axis, up, house: { row, top, from, to, door } } = grand;
    const arch = { x: axis, half: door, spring: up + 1.9, over: door + 0.3 };
    const look = { stuff: 'wall', shade: 1.05, round: 0.03, rough: 0.01, fine: 2 } as const;
    this.masonry.wall([from, to], [row, up], [0.5, 0.45, 0.45, 0.5, 0.45, 0.5, 0.45, 0.5, 0.45, 0.5, 0.45, 0.5, 0.5],
      { long: [1.3, 2], out: [-0.015, 0.015], look, arches: [arch] });
    this.of.piece({ at: [axis, row - 0.5, (up + top) / 2], half: [(to - from) / 2, 0.3, (top - up) / 2], stuff: 'dirt',
      round: 0, fine: 4 });
  }
  // Its arch and its two leaves, and a front of its own that stands out, with a shield over it.
  private door(): void {
    const { of } = this, { axis, up, house: { row, door } } = grand,
      pale = { stuff: 'wall', shade: 1.3, round: 0.04 } as const;
    for (const s of [-1, 1]) {
      of.piece({ at: [axis + s * door / 2, row - 0.1, up + 1.6], half: [door / 2 - 0.02, 0.08, 1.6], stuff: 'wood',
        shade: 0.9, round: 0.02 });
      for (const z of [0.5, 1.5, 2.4]) {
        of.piece({ at: [axis + s * door / 2, row, up + z], half: [door / 2 - 0.1, 0.03, 0.06], stuff: 'iron', round: 0 });
      }
      of.piece({ at: [axis + s * (door + 0.95), row + 0.02, up + 1.95], half: [0.62, 0.1, 1.95], ...pale, shade: 1.1 });
      for (const a of [door + 0.35, door + 1.35]) { this.column(axis + s * a, row + 0.55); }
    }
    for (let i = 0; i < 11; i++) {
      const turn = (i + 0.5) / 11 * Math.PI, [c, s] = [Math.cos(turn), Math.sin(turn)], far = door + 0.2;
      of.piece({ at: [axis + c * far, row + 0.15, up + 1.9 + s * far], half: [0.26, 0.24, 0.24], ways: [[-s, 0, c],
        [0, 1, 0], [c, 0, s]], ...pale });
    }
    of.piece({ at: [axis, row + 0.45, up + 4.05], half: [door + 1.8, 0.55, 0.22], ...pale });
    for (const s of [-1, 1]) {
      of.beam([axis + s * (door + 1.9), row + 0.5, up + 4.3], [axis, row + 0.5, up + 5.4], [1, 0.2], pale);
    }
    of.piece({ at: [axis, row + 0.1, up + 4.7], half: [1.9, 0.2, 0.4], ...pale, shade: 1.4 });
    of.turned([axis, row + 0.42, up + 4.4], [[0, 0], [0.3, 0.2], [0.36, 0.4], [0.3, 0.6], [0, 0.66]], 'gold');
  }
  private column(x: number, y: number): void {
    const { of } = this, { up } = grand;
    of.piece({ at: [x, y, up + 0.15], half: [0.34, 0.34, 0.15], stuff: 'wall', shade: 1.3 });
    of.turned([x, y, up + 0.3], [[0.3, 0], [0.24, 0.1], [0.24, 1.6], [0.2, 3.1], [0.24, 3.2], [0.32, 3.34], [0.32, 3.5],
      [0, 3.5]], 'wall', { sides: 18, shade: 1.3 });
  }
  // Between flat piers, two rows of windows one over another, the lower tall.
  private bays(): void {
    const { of } = this, { axis, up, house: { row, top, from, to } } = grand, each = 2.75;
    const pale = { stuff: 'wall', shade: 1.25, round: 0.03, fine: 2 } as const;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const x = axis + s * (4.9 + i * each);
        of.piece({ at: [x - s * each / 2, row + 0.1, (up + top) / 2], half: [0.24, 0.14, (top - up) / 2], ...pale });
        this.window([x, up + 1.9], [0.55, 1.1]); this.window([x, up + 4.6], [0.5, 0.65]);
      }
      of.piece({ at: [s < 0 ? from + 0.3 : to - 0.3, row + 0.15, (up + top) / 2], half: [0.5, 0.25, (top - up) / 2],
        ...pale });
    }
    for (const [z, out, deep] of [[up + 0.2, 0.16, 0.2], [up + 3.5, 0.14, 0.09], [top - 0.05, 0.4, 0.14]] as const) {
      for (const [a, b] of z < up + 4 ? [[from, axis - 3.2], [axis + 3.2, to]] as const : [[from, to]] as const) {
        of.piece({ at: [(a + b) / 2, row + out / 2, z], half: [(b - a) / 2, out, deep], ...pale });
      }
    }
  }
  private window([x, z]: U, [a, b]: U): void {
    const { of } = this, { house: { row } } = grand, pale = { stuff: 'wall', shade: 1.3, round: 0.02 } as const;
    of.piece({ at: [x, row + 0.02, z], half: [a, 0.03, b], stuff: 'pane', round: 0, cast: false });
    for (const s of [-1, 1]) { of.piece({ at: [x + s * (a + 0.09), row + 0.08, z], half: [0.1, 0.12, b], ...pale }); }
    of.piece({ at: [x, row + 0.14, z + b + 0.13], half: [a + 0.28, 0.2, 0.13], ...pale });
    of.piece({ at: [x, row + 0.12, z - b - 0.08], half: [a + 0.24, 0.18, 0.08], ...pale });
    of.piece({ at: [x, row + 0.06, z], half: [0.03, 0.03, b], ...pale });
  }
  private roof(): void {
    const { of } = this, { axis, house: { row, top, from, to } } = grand, many = 9, steep = 2.6, back = 4;
    for (let i = 0; i < many; i++) {
      const t = (i + 0.5) / many;
      for (let k = 0; k < 10; k++) {
        const wide = (to - from + 0.4) / 10;
        of.piece({ at: [from - 0.2 + wide * (k + 0.5), row + 0.1 - back * t, top + 0.2 + steep * t],
          half: [wide / 2 - 0.01, back / many / 2 + 0.12, 0.07], ways: [[1, 0, 0], [0, 0.84, -0.545], [0, 0.545, 0.84]],
          stuff: 'slate', round: 0.02, shade: of.chance.of(0.85, 1.15) });
      }
    }
    for (const x of [axis - 11, axis - 5.5, axis + 5.5, axis + 11]) {
      of.piece({ at: [x, row - 2.6, top + 2.6], half: [0.45, 0.4, 1.5], stuff: 'wall', shade: 1.1 });
    }
  }
  private fortress(): void {
    const old = { stuff: 'wall', shade: 0.75, round: 0.05, rough: 0.03, fine: 3 } as const, { of, masonry } = this, { axis } = grand;
    const courses = Array.from({ length: 11 }, () => 0.9);
    masonry.wall([1, 35], [0, 5], courses, { long: [1.8, 2.8], out: [-0.06, 0.06], look: old });
    masonry.core([1, 35], [5, 14.5], 0);
    for (let x = 1.6; x < 35; x += 1.5) { of.piece({ at: [x, -0.2, 15.3], half: [0.45, 0.28, 0.5], ...old }); }
    for (const x of [axis - 10, axis + 10]) { this.tower([x, 0.4], 2.4, 17); }
    this.tower([axis, -3.4], 3.2, 20);
  }
  private tower([x, y]: U, out: number, top: number): void {
    const { of } = this, line = Array.from({ length: 12 }, (_, i) => [out * (1.06 - 0.005 * i),
      (top - 5) * i / 11] as const);
    of.turned([x, y, 5], line, 'wall', { sides: 28, shade: 0.8 });
    of.turned([x, y, top], [[out, -0.2], [out + 0.3, 0.1], [out + 0.3, 0.9], [0, 0.9]], 'wall', { sides: 28, shade: 0.85 });
    of.turned([x, y, top + 0.8], GrandHouse.roofed.map(([a, b]) => [a * out / 2.6, b * out / 2.6]), 'slate', { sides: 28 });
    of.piece({ at: [x, y + out, top - 2.4], half: [0.16, 0.12, 0.6], stuff: 'flame', round: 0, cast: false });
  }
}
