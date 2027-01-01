import type { V } from './built-mesh';
import { BuiltParts } from './built-parts';

// A broad-bellied trader laid alongside: her stern to the west, and a castle on it; her hold open amidships; one mast
// before that, with its yard let down and the sail furled on it. All by the box that she lies in, and by how high the
// quay is that her deck is level with.
export class BuiltShip {
  private static readonly ribs = 26;
  // From where to where along her the castle and the open hold are, of one.
  private static readonly castle = 0.24;
  private static readonly hold = [0.37, 0.6] as const;
  constructor(private readonly of: BuiltParts, private readonly box: readonly [number, number, number, number],
    private readonly up: readonly [water: number, deck: number, top: number]) {}
  put(): void { this.sides(); this.deck(); this.belly(); this.stern(); this.rigged(); }
  // Half as broad as she is, so far along; and how high her side goes there over the deck.
  private half(t: number): number {
    const { box: [, , , beam] } = this;
    return beam / 2 * (t < 0.45 ? 0.72 + 0.28 * Math.sin(t / 0.45 * Math.PI / 2) : 1 - ((t - 0.45) / 0.55) ** 2.6);
  }
  private side(t: number): number {
    return t < BuiltShip.castle ? 2.9 : 0.85 + 1.5 * Math.max(0, (t - 0.72) / 0.28) ** 1.6;
  }
  private at(t: number, out: number, z: number): V {
    const { box: [x, y, long, beam] } = this;
    return [x + long * t, y + beam / 2 + out, z];
  }
  private sides(): void {
    const { ribs } = BuiltShip, { up: [water, deck] } = this, { of } = this;
    for (let i = 0; i < ribs; i++) {
      const [s, t] = [i / ribs, (i + 1) / ribs], [a, b] = [this.side(t - 1e-3), this.side(s + 1e-3)];
      for (const way of [1, -1] as const) {
        const rows = [[0.8, water - 0.4, water - 0.4], [0.97, water + 1.6, water + 1.6], [1.02, deck - 0.5, deck - 0.5],
          [1, deck + b, deck + a]] as const;
        for (const [k, [wide, z, zz]] of rows.slice(1).entries()) {
          const [was, low, lower] = rows[k]!, line: V[] = [this.at(s, way * was * this.half(s), low),
            this.at(t, way * was * this.half(t), lower), this.at(t, way * wide * this.half(t), zz),
            this.at(s, way * wide * this.half(s), z)];
          const on = line.map(([x, , up]) => [up, x] as const);
          of.plate(line, on, k === 1 ? 'boards' : 'tar', [0.2, way, 0.1]);
          if (k === 2) { of.plate(line, on, 'boards', [0, -way, 0.1]); }
        }
        // The rail on her side, and a wale where she is broadest.
        of.beam(this.at(s, way * this.half(s), deck + b), this.at(t, way * this.half(t), deck + a), [0.26, 0.14],
          'bark');
        of.beam(this.at(s, way * 1.04 * this.half(s), deck - 0.5), this.at(t, way * 1.04 * this.half(t), deck - 0.5),
          [0.16, 0.24], 'bark');
      }
    }
  }
  private deck(): void {
    const { ribs, castle, hold: [from, to] } = BuiltShip, { up: [, deck], box: [, , , beam] } = this;
    for (let i = 0; i < ribs; i++) {
      const [s, t] = [i / ribs, (i + 1) / ribs], high = s < castle ? deck + 2.1 : deck - 0.02;
      const gap = s >= from && s < to ? beam * 0.22 : 0;
      for (const way of [1, -1] as const) {
        const line = [this.at(s, way * gap, high), this.at(t, way * gap, high), this.at(t, way * this.half(t), high),
          this.at(s, way * this.half(s), high)];
        this.of.plate(line, line.map(([x, y]) => [y, x] as const), 'boards', [0, 0, 1]);
      }
    }
    // The front of the castle, with its rail and the steps up to it.
    const [l, r] = [this.at(castle, -this.half(castle), deck + 2.9), this.at(castle, this.half(castle), deck + 2.9)];
    this.of.beam(l, r, [0.16, 0.12], 'bark');
    for (let k = 0; k <= 6; k++) {
      const [x, y] = [l[0], l[1] + (r[1] - l[1]) * k / 6];
      this.of.beam([x, y, deck + 2.1], [x, y, deck + 2.9], [0.1, 0.1], 'bark');
    }
  }
  // What lies in her, a long way down; and the coaming about it.
  private belly(): void {
    const { hold: [from, to] } = BuiltShip, { up: [water, deck], box: [, , , beam] } = this, wide = beam * 0.22;
    const low = water + 1.2, [a, b] = [from, to];
    const line = [this.at(a, -wide, low), this.at(b, -wide, low), this.at(b, wide, low), this.at(a, wide, low)];
    this.of.plate(line, line.map(([x, y]) => [y, x] as const), 'tar', [0, 0, 1]);
    const back = [this.at(a, -wide, low), this.at(b, -wide, low), this.at(b, -wide, deck), this.at(a, -wide, deck)];
    this.of.plate(back, back.map(([x, , z]) => [z, x] as const), 'tar', [0, 1, 0]);
    for (const way of [1, -1]) {
      this.of.beam(this.at(a, way * wide, deck + 0.16), this.at(b, way * wide, deck + 0.16), [0.2, 0.34], 'bark');
    }
    for (const t of [a, b]) { this.of.beam(this.at(t, -wide, deck + 0.16), this.at(t, wide, deck + 0.16), [0.2, 0.34],
      'bark'); }
    for (let i = 0; i < 9; i++) {
      for (const j of [-1, 0, 1]) {
        const [x, y] = this.at(a + (b - a) * (i + 0.5 + (j ? 0 : 0.5)) / 9.6, j * wide * 0.62, 0);
        BuiltShip.jar(this.of, [x, y, low], 1.25);
      }
    }
  }
  // A jar for oil or wine, so high.
  static jar(of: BuiltParts, [x, y, z]: V, high: number): void {
    const rings = [[0.1, 0], [0.24, 0.22], [0.33, 0.55], [0.3, 0.78], [0.14, 0.9], [0.17, 1]] as const;
    of.turned([x, y], rings.map(([r, up]) => [r * high, z + up * high] as const), 'clay');
  }
  private stern(): void {
    const { up: [water, deck] } = this, half = this.half(0), top = deck + 2.9;
    const line = [this.at(0, -half * 0.8, water), this.at(0, half * 0.8, water), this.at(0, half, top), this.at(0,
      -half, top)];
    this.of.plate(line, line.map(([, y, z]) => [z, y] as const), 'tar', [-1, 0, 0]);
    this.of.beam(this.at(-0.012, 0, water - 0.4), this.at(-0.012, 0, top), [0.3, 0.5], 'bark');
    this.of.beam(this.at(0.02, half * 0.9, top), this.at(0.02, half * 0.9, top + 1.1), [0.08, 0.08], 'bark');
    this.of.turned([this.at(0.02, 0, 0)[0], this.at(0, half * 0.9, 0)[1]], [[0.16, top + 1.1], [0.2, top + 1.3],
      [0.16, top + 1.6], [0, top + 1.75]], 'lamp', 6);
  }
  private rigged(): void {
    const { up: [, deck, top] } = this, { of } = this, mast = 0.665, head = this.at(mast, 0, top);
    const yard = deck + 5.4, foot = this.at(mast, 0, deck - 3);
    of.beam(foot, this.at(mast, 0, deck + 6), [0.46, 0.46], 'bark'); of.beam(this.at(mast, 0, deck + 6), head, [0.32,
      0.32], 'bark');
    // The yard, hauled a little aslant, and the sail rolled on it and tied.
    const [l, r] = [[-0.27, yard - 0.7], [0.3, yard + 0.9]].map(([t, z]) => this.at(mast + t!, 0.45, z!)) as [V, V];
    of.beam(l, r, [0.2, 0.2], 'bark');
    for (let i = 0; i < 12; i++) {
      const [s, t] = [0.05 + i * 0.075, 0.05 + (i + 1) * 0.075].map(p => BuiltParts.part(l, r, p)) as [V, V];
      const wide = 0.44 + 0.2 * Math.sin((i + 0.5) / 12 * Math.PI) + (i % 2) * 0.05;
      of.beam([s[0], s[1], s[2] - 0.24], [t[0], t[1], t[2] - 0.24], [wide, wide], 'canvas');
      of.beam([t[0], t[1], t[2] - 0.56], [t[0], t[1], t[2] + 0.12], [0.07, wide + 0.06], 'rope');
    }
    for (const end of [l, r]) { of.beam(end, this.at(mast, 0, top - 1.2), [0.05, 0.05], 'rope'); }
    for (const way of [1, -1]) {
      for (const t of [-0.07, -0.02, 0.03]) {
        of.beam(this.at(mast + t, way * this.half(mast + t), deck + 1), this.at(mast, 0, top - 1), [0.05, 0.05],
          'rope');
      }
    }
    of.beam(this.at(0.98, 0, deck + 2), head, [0.05, 0.05], 'rope'); of.beam(this.at(0.02, 0, deck + 3), head, [0.05,
      0.05], 'rope');
    of.beam(this.at(0.97, 0, deck + 1.9), this.at(1.09, 0, deck + 3.6), [0.22, 0.22], 'bark');
  }
}
