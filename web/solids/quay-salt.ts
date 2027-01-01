import { quay } from './quay-measures';
import type { Line, U, V } from './solid-types';
import type { Solids } from './solids';

// The work of the Salt-Wives on their quay: their door; the slab where the catch is laid in salt; the salt itself, in
// a heap on boards and in sacks; and a net hung from the gallery to dry.
export class QuaySalt {
  private static readonly sack: Line = [[0, 0], [0.24, 0.01], [0.3, 0.1], [0.31, 0.26], [0.26, 0.42], [0.13, 0.5],
    [0.1, 0.53], [0.17, 0.6], [0.12, 0.62], [0, 0.58]];
  private static readonly heap: Line = [[0.72, 0], [0.6, 0.1], [0.42, 0.28], [0.24, 0.46], [0.1, 0.56], [0, 0.58]];
  constructor(private readonly of: Solids) {}
  put(): void { this.door(); this.slab(); this.salt(); this.net(); }
  private door(): void {
    const { of, of: { chance: r } } = this, { wall, door: { x, half, spring } } = quay, y = wall - 0.34, many = 5;
    for (let i = 0; i < many; i++) {
      const wide = half / many, at = -half + wide * (2 * i + 1);
      const tall = spring + Math.sqrt(Math.max(0, (half + 0.06) ** 2 - at * at));
      of.piece({ at: [x + at, y + r.of(-0.008, 0.008), tall / 2 + 0.05], half: [wide - 0.006, 0.05, tall / 2],
        stuff: 'wood', round: 0.015, rough: 0.008, fine: 0.8, shade: r.of(1.25, 1.5) });
    }
    for (const z of [0.5, 1.45]) {
      of.beam([x - half + 0.04, y + 0.07, z], [x + half - 0.14, y + 0.07, z], [0.03, 0.1], { stuff: 'iron', round: 0 });
    }
    of.turned([x + half - 0.18, y + 0.06, 0.95], [[0.06, 0], [0.07, 0.03], [0.06, 0.1], [0, 0.11]], 'iron', {
      sides: 10 });
    // Its step, white with what has been trodden in and out.
    of.piece({ at: [x, wall + 0.22, 0.03], half: [half + 0.22, 0.3, 0.07], stuff: 'paving', round: 0.04, rough: 0.02,
      shade: 1.9 });
  }
  private slab(): void {
    const { of, of: { chance: r } } = this, { slab: { at: [x, y], half: [a, b], high } } = quay;
    of.piece({ at: [x, y, high - 0.07], half: [a, b, 0.075], stuff: 'paving', round: 0.03, rough: 0.014, shade: 1.7 });
    for (const side of [-1, 1]) {
      of.piece({ at: [x + side * (a - 0.24), y, high / 2 - 0.07], half: [0.15, b - 0.07, high / 2 - 0.07],
        stuff: 'wall', round: 0.03, rough: 0.02, shade: 0.9 });
    }
    of.turned([x - a + 0.3, y - 0.02, high], [[0.24, 0], [0.16, 0.08], [0.06, 0.15], [0, 0.16]], 'salt', { sides: 14 });
    for (let i = 0; i < 4; i++) {
      this.fish([x - 0.06 + i * 0.2, y + r.of(-0.04, 0.04), high + 0.03], r.of(-0.2, 0.2));
    }
  }
  // One herring, its head to the sea.
  private fish([x, y, z]: V, turn: number): void {
    const { of } = this, [c, s] = [Math.cos(turn), Math.sin(turn)], along: V = [-s, c, 0], aside: V = [c, s, 0];
    of.piece({ at: [x, y, z], half: [0.05, 0.028, 0.19], ways: [aside, [0, 0, 1], along], stuff: 'scale', round: 0.045,
      rough: 0, fine: 0.1, taper: 0.35 });
    of.piece({ at: [x - along[0] * 0.22, y - along[1] * 0.22, z], half: [0.06, 0.008, 0.05],
      ways: [aside, [0, 0, 1], along], stuff: 'scale', round: 0, taper: 0.5, shade: 0.7 });
  }
  private salt(): void {
    const { of, of: { chance: r } } = this, { heap, sack } = QuaySalt, [x, y]: U = [-5, 5.35];
    for (let i = 0; i < 4; i++) {
      of.piece({ at: [x - 0.72 + i * 0.48, y, 0.04], half: [0.23, 0.78, 0.035], stuff: 'wood', round: 0.012, fine: 1,
        shade: r.of(0.9, 1.1) });
    }
    of.turned([x, y, 0.06], heap, 'salt', { sides: 26, lean: [0.08, 0.02] });
    for (const [a, b, size] of [[1.5, 4.85, 1], [1.02, 5.2, 0.86]] as const) {
      of.turned([a, b, 0], sack.map(([out, up]) => [out * size, up * size]), 'sack', { sides: 16,
        lean: [r.of(-0.1, 0.1), r.of(0, 0.1)] });
    }
  }
  private net(): void {
    this.of.hung({ many: [18, 14], out: [0, 1, 0], stuff: 'net', at: QuaySalt.meshes });
  }
  private static meshes(this: void, across: number, down: number): V {
    const { lip, up, net: [a, b] } = quay;
    return [a + (b - a) * across, lip + 0.07 + 0.06 * Math.sin(across * 9) * down,
      up + 1.06 - down * (1.75 + 0.5 * Math.sin(across * Math.PI) + 0.12 * Math.sin(across * 14))];
  }
}
