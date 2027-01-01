import { Boulders } from './boulders';
import { grove } from './grove-measures';
import { SquaredBody } from './solid-body';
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
    for (const across of [[-11, 1.4], [2.6, from], [to, 33]] as const) { rock.crag({ across, high: [-0.5, 3.02],
      row: 15.2 }); }
    for (const across of [[-11, 4.4], [6.6, 18.4], [19.6, 33]] as const) { rock.crag({ across, high: [3, 6.42],
      row: 7.1, cleft: fall, whole: true }); }
    rock.crag({ across: [-11, 33], high: [6.4, 17], row: 0.9, cleft: fall, whole: true });
  }
  // Under the edge of the middle terrace: a low dark way behind the water, with its roof on two pillars of the rock.
  private hollow(): void {
    const { rock, of, of: { chance: r } } = this, { hollow: { from, to, back, over } } = grove;
    rock.crag({ across: [from - 5, 17], high: [-0.4, over + 0.2], row: back + 0.2 });
    for (const [a, b, c, d] of [[from, to, 13.1, 15.3], [from, 16.8, 10.7, 13.1]] as const) {
      of.piece({ at: [(a + b) / 2, (c + d) / 2, over + 0.26], half: [(b - a) / 2, (d - c) / 2, 0.26], stuff: 'rock', round: 0 });
    }
    for (let x = from - 0.2; x < to + 0.4; x += r.of(0.7, 1.15)) {
      rock.block([x, 15.05, over + 0.22 + r.of(-0.08, 0.1)], [r.of(0.5, 0.75), 0.42, r.of(0.3, 0.46)]);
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
    for (const [t, h, z] of [[5, 5.5, -0.04], [-3, 10.1, 3.3]] as const) {
      of.hung({ many: [44, Math.ceil(h * 2)], at: GroveRock.slope.bind(undefined, [-11, t, 44, h], [z, z]), out: [0, 0, 1], stuff: 'rock', shade: 0.8 });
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
  // Broad steps of stone on the west; and on the east, out of the hollow and up, narrow ones, the last of logs.
  private stairs(): void {
    const { of, rock, of: { chance: r } } = this, { stairs, rise } = grove;
    for (const [i, { at: [x, y, w, h], foot }] of stairs.entries()) {
      const many = 14, deep = h / many, log = i === 3;
      for (let k = 0; k < many; k++) {
        const high = foot + rise * (many - k) / many, at: V = [x + w / 2 + r.of(-0.05, 0.05),
          y + deep * (k + 0.5) + 0.02, high - 0.2];
        if (log) {
          of.beam([x + 0.1, at[1], high - 0.09], [x + w - 0.1, at[1], high - 0.09], [0.24, 0.2], { stuff: 'wood', round: 0.07, whole: true });
        } else {
          of.piece({ at, half: [w / 2 - 0.02 - r.of(0, 0.08), deep / 2 + 0.06, 0.2], stuff: 'paving', round: 0.05, rough: 0.03, fine: 0.7,
            shade: r.of(0.7, 1), whole: true });
        }
      }
      // The earth that it is laid on.
      of.hung({ many: [6, 20], at: GroveRock.slope.bind(undefined, [x, y + 0.1, w, h], [foot + rise - 0.28, foot - 0.28]), out: [0, 0.6, 0.8], stuff: 'rock', shade: 0.5 });
      // What it goes up between.
      for (const s of [0, 1]) {
        of.piece({ at: [x + w * s + (s ? 0.12 : -0.12), y + h / 2, foot + rise / 2 - 0.3], half: [0.14, h / 2, rise / 2], stuff: 'rock', round: 0 });
      }
      for (let k = 0; k < 4; k++) {
        const s = k % 2, t = 0.25 + 0.5 * Math.floor(k / 2);
        rock.block([x + w * s + (s ? 0.3 : -0.3), y + h * t, foot + rise * (1 - t) + 0.05], [0.36, 0.55, 0.42]);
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
      [17.4, 25.9, 0.05, 0.36], [9.9, 8, 3.6, 0.6], [16, 7.9, 3.7, 0.7], [20.6, 8, 3.7, 0.8], [0.2, 8.2, 3.7, 0.8],
        [9.6, 1.6, 7.1, 0.9],
      [16.6, 1.5, 7.2, 1], [0.6, 1.8, 7.2, 1.1], [21, 2, 7.1, 0.9]] as const) {
      this.rock.block([x, y, z], [size, size * 0.8, size * 0.75], 0.1);
    }
  }
}
