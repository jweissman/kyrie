import type { Colour } from './brush';
import { Solid } from './solid';

const bark: Colour = [99, 57, 34], umber: Colour = [73, 44, 26], sap: Colour = [239, 189, 122];
const gold: Colour = [210, 155, 65], red: Colour = [134, 48, 33], paper: Colour = [223, 202, 159];
const stone: Colour = [162, 152, 130], pale: Colour = [202, 193, 166], dark: Colour = [103, 98, 88];
const water: Colour = [50, 123, 136], light: Colour = [148, 210, 204];

export class StillLife extends Solid {
  // Crosscut billets on two sleepers. Each upper course settles between the rounds below.
  logs(): void {
    const [w, depth] = this.align();
    const n = Math.max(2, Math.floor((w - 40) / 30));
    this.scale = Math.min(1, w / (n * 30 + 27), depth / 100);
    const end = n * 15 + 4;
    this.angle += 0.11 / (n / 4 + 1);
    for (const y of [-22, 22]) {
      this.block(umber, 0, y, 0, 2 * end + 12, 12, 8, 1);
      for (const x of [-end, end]) { this.block(bark, x, y, 7, 8, 9, 40, 2); }
    }
    const { dice } = this.it;
    for (let j = 0; j < Math.min(3, n); j++) {
      for (let i = 0; i < n - j; i++) {
        if (j === 2 && i === n - 3) { continue; }
        const x = (i - (n - 1 - j) / 2) * 30, z = 23 + j * 25.8;
        this.billet(x, z, dice.between(-37, -30), dice.between(28, 37));
      }
    }
  }
  private billet(x: number, z: number, a: number, b: number): void {
    const { dice } = this.it;
    const rind = dice.next() < 0.45 ? bark : umber, heart: Colour = [185, 108, 44];
    const core = dice.between(6, 10);
    this.rod(rind, 15, [x, a, z], [x, b, z]);
    for (const side of [-1, 1]) {
      const y = side < 0 ? a : b;
      this.rod(sap, 12.6, [x, y, z], [x, y + side, z]);
      this.rod(heart, core, [x + 1, y, z - 1], [x + 1, y + 1.5 * side, z - 1]);
      this.rod([233, 179, 104], core * 0.56, [x + 1, y, z - 1], [x + 1, y + 2 * side, z - 1]);
      const t = dice.next() * 6.28;
      this.rod(bark, 1.2, [x + 13 * Math.cos(t), y + side * 1.8, z + 13 * Math.sin(t)],
        [x + 3 * Math.cos(t), y + side * 2, z + 3 * Math.sin(t)], 0.5);
    }
    for (let j = 0; j < 4; j++) {
      const t = j * 0.77 + dice.between(0.2, 0.6), u = x + 14.5 * Math.cos(t), v = z + 14.5 * Math.sin(t);
      this.rod(j % 2 ? [144, 86, 48] : [59, 35, 25], 1.6, [u, a + 3, v], [u, b - dice.between(4, 25), v], 1);
    }
  }
  fountain(): void {
    const size = Math.min(this.it.box[2], this.it.box[3]);
    this.scale = Math.min(1, size / 3);
    this.turn(dark, 0, 0, 0, 141, 8, 141, 14, 134, 14, 0);
    this.turn(stone, 0, 0, 12, 131, 33, 131, 36, 128, 36, 114, 14, 114);
    this.turn(pale, 0, 0, 31, 134, 37, 134, 40, 131, 40, 113, 37, 111, 31, 111);
    for (let i = 0; i < 24; i++) {
      const t = i * Math.PI / 12, x = Math.cos(t), y = Math.sin(t);
      this.rod(dark, 1, [112 * x, 112 * y, 40], [132 * x, 132 * y, 40]);
    }
    this.turn(water, 0, 0, 26, 115, 26, 0);
    this.turn(pale, 0, 0, 24, 38, 36, 38, 42, 28, 58, 18, 84, 17, 94, 40);
    this.turn(stone, 0, 0, 82, 19, 96, 55, 104, 60, 105, 50, 95, 50);
    this.turn(pale, 0, 0, 101, 60, 107, 60, 108, 51, 102, 50);
    this.turn([68, 146, 156], 0, 0, 102, 51, 102, 0);
    this.turn(pale, 0, 0, 100, 16, 111, 16, 118, 9, 118, 0);
    this.rod(light, 4, [0, 0, 117], [0, 0, 141]);
    for (let i = 0; i < 5; i++) {
      const t = i * Math.PI * 0.4 + 0.25, x = Math.cos(t), y = Math.sin(t);
      const arc = Array.from({ length: 8 }, (_, q) =>
        [x * (52 + 5 * q), y * (52 + 5 * q), 108 + q * (4 - 2.25 * q)] as const);
      for (let j = 0; j < 7; j++) { this.rod(light, 4, arc[j]!, arc[j + 1]!); }
      this.orb(light, x * 87, y * 87, 27, 9, 8, 4);
      this.turn([106, 181, 182], x * 87, y * 87, 27, 15, 27, 17);
      this.rod(light, 2, [0, 0, 141], [x * 10, y * 10, 145]);
      this.rod(light, 2, [x * 10, y * 10, 145], [x * 20, y * 20, 134]);
    }
  }
  books(): void {
    for (const [i, colour] of ([red, [48, 93, 83], bark] as const).entries()) {
      this.angle = [0.1, -0.12, 0.03][i]!;
      this.volume(colour, i * 9);
    }
  }
  private volume(c: Colour, z: number): void {
    this.block(c, 0, 0, z, 33, 43, 2); this.block(paper, 0, 0, z + 2, 30, 40, 5);
    this.block(c, 0, 0, z + 7, 33, 43, 2); this.block(c, -15, 0, z, 5, 43, 9);
    for (const y of [-15, 15]) { this.block(gold, -15, y, z + 9, 5, 2, 1); }
    this.block(gold, 1, -2, z + 9, 13, 17, 1); this.block(c, 1, -2, z + 10, 10, 14, 1);
  }
  bound(): void { this.angle -= 0.21; this.volume(red, 0); }
  spread(): void {
    this.block(red, 0, 0, 0, 61, 43, 2);
    for (const sign of [-1, 1]) {
      const x = sign * 15;
      this.block(paper, x, 0, 2, 27, 39, 4);
      this.orb([242, 226, 188], x, 0, 6, 14, 20, 3);
      for (const y of [-11, -5, 1, 7, 13]) {
        this.block(y === -11 ? red : bark, x, y, 8, 16, 1.5, 1.2);
      }
    }
    this.block(red, 5, 15, 9, 3, 24, 1);
  }
  paint(kind: 'books' | 'fountain' | 'logs' | 'bound' | 'spread', lift = 0, angle = 0): void {
    this.angle = angle;
    this.lift = lift;
    if (kind === 'bound' || kind === 'spread') {
      this.scale = Math.min(1, Math.min(this.it.box[2], this.it.box[3]) * 1.5);
    }
    this[kind](); this.finish();
  }
}
