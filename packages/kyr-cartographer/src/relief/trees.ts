import type { Colour } from './brush';
import { Foliage } from './foliage';
import type { Vertex } from './surface';
import { ThingBrush } from './thing-brush';

const leaf = {
  oak: [[28, 61, 38], [166, 192, 62]], tree: [[25, 60, 37], [116, 175, 65]],
  beech: [[82, 22, 41], [252, 118, 43]], oldtree: [[109, 43, 20], [255, 206, 58]],
  blossom: [[146, 52, 88], [255, 202, 221]], thorn: [[41, 65, 39], [156, 181, 82]],
  pear: [[28, 69, 41], [142, 191, 64]], willow: [[35, 73, 47], [169, 196, 72]],
  cedar: [[18, 53, 48], [102, 173, 134]], juniper: [[19, 61, 58], [119, 180, 155]],
  fir: [[15, 49, 46], [90, 155, 122]], cypress: [[15, 49, 34], [89, 140, 60]],
} as const;
export type Species = keyof typeof leaf | 'palm';
type Tip = readonly [x: number, y: number, z: number, radius: number];
const bark: Colour = [125, 76, 43], wood: Colour = [101, 60, 37], tau = Math.PI * 2;

// A tree spans two hundred units. Each tip gives the end of a limb and the spread of its leaves.
// A little variation in the forks keeps neighbouring trees from growing in step.
export class Trees extends Foliage {
  paint(kind: Species, lift = 0, angle = 0): void {
    const { box: [, , w, h], dice } = this.it;
    this.scale = Math.min(w, h) / 2;
    this.surface.tree();
    this.lift = lift;
    this.angle = angle + dice.either(0.14);
    // The trunk starts at the centre of its allotted ground, even at the edge of a pool.
    this.centre = [this.it.cx + 0.33 * this.scale * Math.sin(this.angle),
      this.it.cy - 0.33 * this.scale * Math.cos(this.angle)];
    if (kind === 'palm') { this.palm(); }
    else if (kind === 'fir' || kind === 'cypress') { this.spire(kind); }
    else if (kind === 'cedar' || kind === 'juniper') { this.evergreen(kind); }
    else if (kind === 'willow') { this.willow(); }
    else { this.crown(kind); }
    this.finish();
  }
  private roots(x: number, r: number): void {
    const { dice } = this.it;
    this.rod(bark, r * 1.18, [x, 33, 0], [x, 33, 21], r);
    for (let i = 0; i < 6; i++) {
      const a = i * tau / 6 + dice.either(0.37), d = r * dice.between(1.7, 2.65);
      const end: Vertex = [x + d * Math.cos(a), 33 + d * Math.sin(a), 1];
      const from: Vertex = [x + Math.cos(a) * r * 0.8, 33 + Math.sin(a) * r * 0.8, 10];
      this.rod(i % 2 ? wood : bark, r * 0.5, from, end, 0.8);
    }
  }
  private crown(kind: 'tree' | 'oak' | 'oldtree' | 'beech' | 'pear' | 'blossom' | 'thorn'): void {
    const spreading = kind === 'oak' || kind === 'oldtree', wide = spreading ? 12 : kind === 'thorn' ? 7 : 9;
    const fork: Vertex = [spreading ? -10 : 2, 33, spreading ? 39 : 46];
    this.roots(0, wide);
    this.rod(bark, wide * 1.08, [0, 33, 14], fork, wide * 0.83);
    if (spreading) { this.oak(kind, fork); return; }
    const ends: Tip[] = kind === 'pear' || kind === 'beech'
        ? [[-32, 20, 114, 38], [39, 22, 103, 34], [-48, 39, 89, 30], [17, 12, 142, 35],
          [44, 48, 120, 29], [0, 54, 108, 37], [-11, 32, 151, 35]]
        : kind === 'thorn' || kind === 'blossom'
          ? [[-60, 22, 75, 26], [-41, 28, 96, 29], [-19, 20, 110, 26], [15, 25, 100, 31],
            [51, 29, 114, 30], [63, 39, 88, 23], [-20, 53, 78, 24], [26, 61, 95, 24]]
          : [[-42, 16, 97, 42], [37, 12, 110, 40], [47, 46, 96, 39], [-40, 52, 99, 36],
            [4, 58, 105, 39], [-5, 25, 135, 50]];
    for (const [x, y, z, r] of ends) {
      const tip: Vertex = [x + this.it.dice.either(5), y, z + this.it.dice.either(6)];
      this.limb(fork, tip, wide * 0.51);
      this.tuft(tip, r, leaf[kind], 0.84, 0.91 - x / 520);
      if (kind === 'pear' || kind === 'thorn' || kind === 'blossom') { this.bloom(kind, tip, r); }
    }
  }
  private oak(kind: 'oak' | 'oldtree', fork: Vertex): void {
    // Three knees carry the crown. Leave a window on either side of the upright limb.
    const boughs: [Vertex, Tip[]][] = [
      [[-42, 30, 53], [[-75, 30, 78, 26], [-45, 12, 107, 36], [-38, 49, 99, 30]]],
      [[21, 39, 55], [[72, 33, 90, 29], [44, 19, 117, 39], [32, 61, 109, 30]]],
      [[-13, 24, 81], [[-14, 14, 135, 40], [17, 20, 126, 32], [-9, 51, 117, 30]]],
    ];
    for (const [joint, tips] of boughs) {
      this.rod(bark, 10, fork, joint, 7);
      for (const [x, y, z, r] of tips) {
        const tip: Vertex = [x + this.it.dice.either(4), y, z + this.it.dice.either(6)];
        this.limb(joint, tip, 5);
        this.tuft(tip, r, leaf[kind], 0.64, 0.68 + (z - 75) / 175 - x / 490);
      }
    }
  }
  private limb(base: Vertex, tip: Vertex, r: number): void {
    const x = tip[0] - base[0], z = tip[2] - base[2];
    const bend: Vertex = [base[0] + x * 0.61 + this.it.dice.either(6), (base[1] + tip[1]) / 2, base[2] + 0.36 * z];
    this.rod(wood, r, base, bend, r * 0.77);
    this.rod(bark, r * 0.83, bend, tip, r * 0.32);
    this.rod(wood, r * 0.54, bend, [tip[0] - Math.sign(x) * 13, tip[1], tip[2] - 5], 1);
  }
  private bloom(kind: 'pear' | 'thorn' | 'blossom', [x, y, z]: Vertex, r: number): void {
    const { dice } = this.it;
    if (kind === 'pear') {
      const a = x + dice.either(0.24) * r, b = y + r * 0.92, h = z - r * 0.035;
      this.rod(wood, 1.25, [a, b, h], [a + 3, b - 14, h + 16]);
      this.turn([255, 192, 44], a, b, h - 6, 0, h - 3, 6, h, 6, h + 9, 2, h + 10, 0);
      this.orb([255, 244, 123], a - 2, b + 3, h + 2, 2.7);
      return;
    }
    for (let i = 0; i < (this.fine ? 15 : 6); i++) {
      const a = i * 2.4, d = r * Math.sqrt(this.leaves.next()), u = x + d * Math.cos(a), v = z + d * Math.sin(a) * 0.81;
      const b = y + r * 0.98 * Math.sqrt(1 - (d / r) ** 2);
      this.flower([u, b, v], kind === 'thorn' ? [255, 251, 226] : [255, 202, 214], this.leaves.between(3.5, 6.2));
    }
  }
  private evergreen(kind: 'cedar' | 'juniper'): void {
    const cedar = kind === 'cedar', x = cedar ? 0 : -26;
    this.roots(x, 10);
    const joints: Vertex[] = cedar ? [[0, 33, 15], [-4, 34, 96], [3, 26, 158]]
      : [[-26, 33, 14], [-6, 32, 41], [-22, 28, 71], [12, 23, 113]];
    for (let i = 1; i < joints.length; i++) {
      this.rod(cedar ? bark : [169, 119, 74], 13 - 3 * i, joints[i - 1]!, joints[i]!, 11 - 3 * i);
    }
    const ends: Tip[] = cedar
      ? [[-65, 27, 71, 32], [-27, 27, 74, 26], [59, 35, 86, 38], [19, 33, 83, 25],
        [-49, 35, 120, 36], [-12, 36, 117, 24], [49, 25, 129, 28], [16, 29, 126, 22],
        [-13, 33, 161, 35], [22, 32, 160, 27]]
      : [[-62, 34, 67, 28], [-36, 22, 92, 26], [54, 39, 79, 32], [8, 52, 88, 20], [26, 20, 113, 34]];
    for (const [u, y, z, r] of ends) {
      const base: Vertex = cedar ? [0, 32, z - 16] : joints[z > 80 ? 2 : 1]!;
      const tip: Vertex = [u, y, z];
      this.limb(base, tip, 4.6);
      this.tuft(tip, r, leaf[kind], cedar ? 0.22 : 0.44, z / 280 + 0.4);
      if (!cedar) {
        for (let i = 0; i < 3; i++) { this.orb([95, 146, 219], u + 5 * i, y + r * 0.72, z + i % 2 * 4, 3); }
      }
    }
  }
  private spire(kind: 'fir' | 'cypress'): void {
    const fir = kind === 'fir', top = fir ? 187 : 201;
    this.roots(0, 8);
    this.rod(wood, 9, [0, 33, 12], [0, 33, top], 1);
    for (let i = 0; i < 7; i++) {
      const z = 51 + i * 22, r = fir ? 82 - i * 11 : 34 - Math.max(0, i - 2) * 5.6;
      if (!fir) {
        this.tuft([0, 33, z], r, leaf.cypress, i < 5 ? 1.1 : 2.2, 0.46 + i * 0.09);
        continue;
      }
      for (let k = 0; k < 10; k++) {
        const a = tau * k / 10 + 0.97 * i, u = Math.cos(a), v = Math.sin(a);
        const d = r * this.it.dice.between(0.77, 1.12), high = z + 30;
        const colour = ThingBrush.between(...leaf.fir, 0.25 + 0.08 * i - u * 0.21 + this.it.dice.either(0.1));
        this.blade(colour, [0, 33, high], [d * u, 33 + d * v * 0.65, z - 3], d * 0.41);
        for (const s of [-1, 1]) {
          this.blade(ThingBrush.of3(colour, 1.36), [d * u * 0.18, 33 + d * v * 0.12, high - 4],
            [d * (u * 0.83 - v * 0.21 * s), 33 + d * (v * 0.51 + u * 0.15 * s), z], d * 0.18);
        }
      }
    }
  }
  private willow(): void {
    this.roots(0, 11);
    this.rod(wood, 11, [0, 33, 12], [-8, 33, 77], 7);
    for (let i = 0; i < 9; i++) {
      const t = i * tau / 9, x = 47 * Math.cos(t), y = 28 + 32 * Math.sin(t), z = 125 + this.it.dice.either(9);
      this.limb([-8, 33, 72], [x, y, z], 5);
      this.tuft([x, y, z], 35, leaf.willow);
      for (let j = 0; j < 10; j++) {
        const a = t + (j - 4.5) * 0.15, u = x + 34 * Math.cos(a), v = y + 29 * Math.sin(a);
        const low = this.it.dice.between(36, 75) + Math.max(0, v - 50) * 0.57;
        const end = low + (Math.abs(u) < 24 ? 22 : 0);
        const colour = ThingBrush.between(...leaf.willow, this.it.dice.between(0.15, 0.89));
        this.blade(colour, [x, y, z + 11], [u, v, z - 12], 8);
        this.blade(colour, [u, v, z - 6], [u - 3, v + 3, end], 6);
        for (let h = z - 16; h > end; h -= 11) {
          const side = this.it.dice.either(6);
          this.blade(ThingBrush.of3(colour, 1.12), [u, v, h], [u + side, v + 3, h - 15], 2.8);
        }
      }
    }
    this.tuft([0, 32, 143], 47, leaf.willow);
  }
  private tip([dx, dy, sag]: Vertex, f: number): Vertex {
    return [12 + dx * f, 33 + dy * f, 143 + 89 * f - sag * f * f];
  }
  private palm(): void {
    this.roots(-19, 8);
    for (let i = 0; i < 13; i++) {
      const x = -19 + 0.19 * i * i, z = 12 + 10 * i;
      this.rod(i % 2 ? bark : [164, 105, 61], 10 - i * 0.32, [x, 33, z], [x + 0.4 * i, 33, z + 11], 8 - i * 0.3);
    }
    for (let i = 0; i < 11; i++) {
      const t = i * tau / 11, u = Math.cos(t), v = Math.sin(t), r = (i % 2 ? 77 : 92) - 11 * u;
      const colour = ThingBrush.between([27, 89, 51], [139, 188, 48], this.it.dice.between(0.24, 1) - 0.14 * u);
      const frond: Vertex = [u * r, v * 61, i % 2 ? 109 : 125];
      for (let j = 0; j < 10; j++) {
        const f = j / 10, base = this.tip(frond, f), [x, y, z] = this.tip(frond, f + 0.12);
        const d = 15 * Math.sin(0.2 + f * 3);
        this.rod(colour, 2, base, [x, y, z]);
        for (const s of [-1, 1]) { this.blade(colour, base, [x - v * d * s, y + u * d * s, z - d], 5); }
      }
    }
    for (let i = -1; i <= 1; i++) { this.orb(wood, 13 + i * 8, 40, 135 + i % 2 * 4, 6); }
  }
}
