import { Boulders } from './boulders';
import { grove } from './grove-measures';
import { SquaredBody } from './solid-body';
import { SolidStair } from './solid-stair';
import type { U, V } from './solid-types';
import { Ways } from './solid-ways';
import type { Solids } from './solids';

// The rock under the old fortress, in three steps, where the spring breaks out of it; the hollow behind the lower fall;
// the stairs cut in it; and what has fallen from it.
export class GroveRock {
  private readonly rock: Boulders;
  constructor(private readonly of: Solids) { this.rock = new Boulders(of); }
  put(): void { this.faces(); this.hollow(); this.mouth(); this.mass(); this.stairs(); this.rims(); this.wet();
  this.fallen(); }
  private faces(): void {
    const { rock } = this, { fall, hollow: { from, to } } = grove;
    for (const across of [[-11, 1], [3, from], [to, 33]] as const) {
      rock.crag({ across, high: [-0.5, 3.02], row: 15.2, gaps: [1, 3] });
    }
    for (const across of [[-11, 4], [7, 18], [20, 33]] as const) {
      rock.crag({ across, high: [3, 6.42], row: 7.1, cleft: fall, whole: true, gaps: [4, 7, 18, 20] });
    }
    rock.crag({ across: [-11, 33], high: [6.4, 17], row: 0.9, cleft: fall, whole: true });
  }
  // Under the edge of the middle terrace: a low dark way behind the water, with its roof on two pillars of the rock.
  private hollow(): void {
    const { rock, of, of: { chance: r } } = this, { hollow: { from, to, back, over, thick } } = grove;
    rock.crag({ across: [from - 5, 17], high: [-0.4, over + 0.2], row: back + 0.2 });
    for (const [a, b, c, d] of [[from, to, 13.1, 14.95], [from, 16.8, 10.7, 13.1]] as const) {
      of.piece({ at: [(a + b) / 2, (c + d) / 2, over + thick / 2],
        half: [(b - a) / 2, (d - c) / 2, thick / 2], stuff: 'rock', round: 0, shade: 0.3 });
    }
    for (let x = from - 0.2; x < to + 0.4; x += r.of(0.7, 1.15)) {
      rock.block([x, 15 + r.of(-0.08, 0.1), over + 0.5 + r.of(-0.2, 0.12)], [r.of(0.5, 0.8), 0.42, r.of(0.36, 0.62)],
        0.08);
    }
    for (const [x, wide] of [[8, 0.75], [10.3, 0.42], [16.1, 0.5], [18.9, 0.7]] as const) {
      rock.block([x, 14.7, 1.1], [wide, 0.5, 1.75], 0.05);
    }
  }
  // Where the spring comes out: a low mouth, between two great stones and under a third.
  private mouth(): void {
    for (const [x, y, z, a, b, c] of [[11.7, 1.1, 10.1, 0.75, 0.7, 1.1], [14.5, 1, 9.9, 0.85, 0.75, 1.3],
      [13.1, 0.9, 11.1, 1.7, 0.8, 0.5]] as const) {
      this.rock.block([x, y, z], [a, b, c], 0.05, 0.9);
    }
  }
  // What is behind the faces, as the light knows it.
  private mass(): void {
    const { of } = this;
    const { hollow: { from, to, back }, rise } = grove;
    // And as it is seen where it is opened about whoever is in it.
    for (const [t, h, z, shade] of [[5, 7, -0.06, 0.16], [-3, 10.1, 3.3, 0.5]] as const) {
      of.hung({ many: [44, Math.ceil(h * 2)], at: GroveRock.slope.bind(undefined, [-11, t, 44, h], [z, z]),
        out: [0, 0, 1], stuff: 'rock', shade });
    }
    of.bodies.push(new SquaredBody([11, -2.4, 12], [18, 2.6, 6], Ways.plain), new SquaredBody([11, 2.6, 1.2],
      [18, 4.2, 1.9], Ways.plain));
    for (const { up, ground } of grove.terraces.slice(1)) {
      for (const [l, t, w, h] of ground) {
        const cut = up < 5 && l < to && l + w > from ? Math.min(h, back - 0.2 - t) : h;
        if (cut <= 0) { continue; }
        of.bodies.push(new SquaredBody([l + w / 2, t + cut / 2 - 0.1, up - rise / 2 - 0.5], [w / 2 - 0.05,
          cut / 2 - 0.3, rise / 2 - 0.2], Ways.plain));
      }
    }
  }
  // Flat, or going down to the south from one height to another.
  private static slope(this: void, [x, y, w, h]: readonly [number, number, number, number], [top, foot]: U, a: number,
    b: number): V { return [x + w * a, y + h * b, top + (foot - top) * b]; }
  // Broad steps of stone on the west; and on the east, out of the hollow and up, narrow ones, the last of logs. They
  // are cut into the slope: nothing of it stands out past the wall beside them.
  private stairs(): void {
    const { of } = this, { stairs, rise } = grove, many = 14;
    for (const [i, { at: [x, y, w, h], foot }] of stairs.entries()) {
      const log = i === 3, steps = new SolidStair(of, { at: [x - 0.06, y, w + 0.12, h], from: foot, rise, up: 3, many,
        look: log ? { stuff: 'wood', round: 0.02, rough: 0.012, fine: 1.4, shade: 0.72 }
          : { stuff: 'paving', round: 0.045, rough: 0.026, fine: 1.1, shade: 0.94 } });
      steps.steps();
      if (log) { this.logs(steps, many); }
      // The rock that it is cut in, close under it and dark: nothing that grows is laid beneath a stair (OR-14417).
      of.hung({ many: [4, 14], at: GroveRock.slope.bind(undefined, [x - 0.06, y + 0.1, w + 0.12, h],
        [foot + rise - 0.34, foot - 0.34]), out: [0, 0.6, 0.8], stuff: 'rock', shade: 0.45, whole: true });
      this.cheeks([x, y, w, h], foot);
    }
  }
  // A log along the edge of each step of boards.
  private logs(steps: SolidStair, many: number): void {
    for (let k = 1; k <= many; k++) {
      this.of.beam(steps.on((k - 0.98) / many, -1.05, 0.5 * grove.rise / many), steps.on((k - 0.98) / many, 1.05,
        0.5 * grove.rise / many), [0.17, 0.17], { stuff: 'wood', round: 0.07, whole: true });
    }
  }
  // What a stair goes up between: as far as it is cut in, the side of the cut, with a rim of stones on the turf; and
  // past the wall's line, where it stands free, a low wall that goes down with it.
  private cheeks([x, y, w, h]: readonly [number, number, number, number], foot: number): void {
    const { of, of: { chance: r } } = this, { rise, terraces } = grove, top = foot + rise;
    const end = Math.min(y + h, terraces.find(t => t.up === top)!.lip - 0.25), many = Math.round((y + h - end) / 0.62);
    for (const side of [0, 1]) {
      const at = x + w * side + (side ? 0.13 : -0.13);
      of.piece({ at: [at, (y + end) / 2, foot + rise / 2 - 0.1], half: [0.14, (end - y) / 2, rise / 2 - 0.02],
        stuff: 'rock', round: 0, whole: true });
      const rim = Math.round((end - y) / 0.7);
      for (let k = 0; k < rim; k++) {
        of.piece({ at: [at + r.of(-0.03, 0.03), y + (end - y) * (k + 0.5) / rim, top + 0.02], half: [0.2, 0.34,
          r.of(0.12, 0.17)], stuff: 'paving', round: 0.06, rough: 0.03, fine: 2, shade: r.of(0.8, 1), whole: true });
      }
      for (let k = 0; k < many; k++) {
        const row = end + (y + h - end) * (k + 0.5) / many, high = foot + rise * (y + h - row) / h + 0.42;
        of.piece({ at: [at + r.of(-0.02, 0.02), row, high / 2 - 0.1], half: [0.17, 0.3, high / 2 + 0.02],
          stuff: 'paving', round: 0.06, rough: 0.03, fine: 2, shade: r.of(0.72, 0.95), whole: true });
      }
    }
  }
  // Stones about each pool, but where water comes in and goes out.
  private rims(): void {
    const { rock, of: { chance: r } } = this;
    for (const { pool: [x, y, a, b], up } of grove.terraces) {
      const many = Math.round((a + b) * 5);
      for (let i = 0; i < many; i++) {
        const turn = i / many * 2 * Math.PI, [c, s] = [Math.cos(turn), Math.sin(turn)];
        if (Math.abs(c) < 0.42 && (s < 0 || up > 0) || !up && c > 0.72 && s > 0 || r.next() < 0.12) { continue; }
        rock.block([x + c * (a + 0.2), y + s * (b + 0.2), up + r.of(-0.08, 0.06)], [r.of(0.24, 0.48), r.of(0.22, 0.38),
          r.of(0.16, 0.28)]);
      }
    }
  }
  // In the water, which goes round them; and at each lip and on the rock under it, which the water breaks on.
  private wet(): void {
    const { rock } = this, { stones, water, fall } = grove;
    for (const [x, y, size, up] of stones) { rock.block([x, y, up + water + size * 0.2], [size, size * 0.8,
      size * 0.8]); }
    for (const [x, y, z, size] of [[fall + 0.3, 15.3, 3.34, 0.24], [fall + 0.26, 7.25, 6.72, 0.22], [fall - 0.6, 6.85,
      5.1, 0.6], [fall + 0.75, 7.2, 4.4, 0.55]] as const) {
      rock.block([x, y, z], [size * 1.3, size, size * 0.6], 0.1, 0.55);
    }
  }
  private fallen(): void {
    for (const [x, y, z, size] of [[9, 20.3, 0.1, 0.4], [18.6, 17.6, 0.3, 0.8], [7.6, 15.9, 0.3, 0.7],
      [20.6, 19.2, 0.2, 0.55], [19.9, 25.6, 0.1, 0.42],
      [17.4, 25.9, 0.05, 0.36], [9.9, 8, 3.6, 0.6], [11.3, 7.6, 3.5, 0.42], [14.6, 7.7, 3.5, 0.5], [8.3, 7.5, 3.5,
        0.34], [16, 7.9, 3.7, 0.7], [20.6, 8, 3.7, 0.8], [0.2, 8.2, 3.7, 0.8],
        [9.6, 1.6, 7.1, 0.9],
      [16.6, 1.5, 7.2, 1], [0.6, 1.8, 7.2, 1.1], [21, 2, 7.1, 0.9]] as const) {
      this.rock.block([x, y, z], [size, size * 0.8, size * 0.75], 0.1);
    }
  }
}
