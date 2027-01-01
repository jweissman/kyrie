import type { Colour } from './brush';
import { Solid } from './solid';

const oak: Colour = [137, 84, 50], dark: Colour = [78, 48, 29], wood: Colour = [178, 119, 69];
const iron: Colour = [65, 66, 69], sand: Colour = [194, 176, 143], stone: Colour = [139, 128, 111];
const rope: Colour = [192, 141, 72], straw: Colour = [215, 164, 70], chaff: Colour = [244, 206, 123];
const water: Colour = [55, 122, 133], glint: Colour = [165, 219, 208];

export class Farmstead extends Solid {
  paint(kind: 'skep' | 'well' | 'wellhouse' | 'hay' | 'sacks' | 'handcart' | 'manger' | 'trough'): void {
    if (kind === 'handcart' && !this.it.across && this.it.facing % 2) { this.angle = Math.PI / 2; }
    else { this.align(); }
    this[kind]();
    this.finish();
  }
  private skep(): void {
    // An open stand lifts the straw away from wet ground. Leave a lip in front of the flight hole.
    for (const x of [-24, 24]) {
      for (const y of [-21, 21]) { this.block(dark, x, y, 0, 9, 9, 15, 1); }
      this.block(oak, x, 0, 10, 8, 65, 5);
    }
    for (const y of [-24, 0, 24]) { this.block(wood, 0, y, 15, 72, 23, 5, 1); }
    const radii = [34, 35, 35, 35, 33, 30, 24, 14];
    for (const [i, r] of radii.entries()) {
      const z = 20 + i * 7, next = radii[i + 1] ?? 4;
      this.turn([158, 92, 32], 0, 0, z, r - 2, z + 7, next - 2, z + 7, 0);
      this.turn(i % 2 ? [201, 139, 50] : [219, 159, 66], 0, 0, z, r - 2, z + 2, r, z + 5, r, z + 7, next - 2);
      for (let j = 0; j < 10; j++) {
        const t = j * Math.PI / 5 + (i % 2 ? 0.07 : 0.15), c = Math.cos(t), s = Math.sin(t);
        this.rod([249, 198, 106], 1.5, [c * r, s * r, z + 1],
          [c * r - s * 2, s * r + c * 2, z + 5]);
      }
    }
    this.turn(rope, 0, 0, 75, 7, 78, 5, 78, 0);
    for (const x of [-6, 6]) { this.rod(wood, 2, [x, 0, 75], [x * 0.7, 0, 84]); }
    this.rod(rope, 2.4, [-5, 0, 84], [5, 0, 84]);
    this.turn(dark, 0, 0, 32, 35, 34, 36, 36, 35);
    this.block([46, 30, 18], 0, 33, 21, 19, 5, 8);
    this.rod([46, 30, 18], 9.5, [0, 30, 28], [0, 36, 28]);
    this.rod(rope, 2, [-13, 33, 38], [13, 33, 38]);
    this.block(wood, 0, 37, 19, 29, 17, 4, 1);
  }
  private sacks(): void {
    const cloth: Colour = [197, 162, 112], stripe: Colour = [137, 65, 42];
    this.turn(cloth, -19, -13, 0, 16, 6, 21, 31, 22, 43, 17, 52, 6, 62, 12, 63, 7, 56, 0);
    this.turn(dark, -19, -13, 50, 9, 54, 9, 54, 6);
    for (const s of [-1, 1]) {
      this.rod(rope, 1.7, [-19, -5, 53], [-19 + s * 9, 5, 41]);
      this.rod(sand, 2, [-19 + s * 15, -7, 43], [-19 + s * 5, -8, 51]);
    }
    this.turn(stripe, -19, -13, 22, 22, 27, 22.5);
    // The second sack has a rolled cuff and a mound of grain visible through the neck.
    this.turn([226, 200, 146], 18, 13, 0, 17, 9, 23, 26, 22, 37, 19, 38, 15, 32, 14, 32, 0);
    this.turn(stripe, 18, 13, 31, 22, 36, 22, 38, 19);
    this.orb(rope, 18, 13, 34, 15, 15, 6);
    for (let i = 0; i < 21; i++) {
      const r = Math.sqrt(i) * 3.2;
      this.orb(i % 3 ? straw : chaff, 18 + r * Math.cos(i * 2.4), 13 + r * Math.sin(i * 2.4), 40 - r / 4, 2.4);
    }
  }
  private hay(): void {
    const { dice } = this.it;
    for (const z of [0, 13, 26]) {
      this.block([181, 127, 51], 0, 0, z, 79, 58, 14, 5);
      for (let j = 0; j < 11; j++) {
        const v = z + dice.between(2, 13), x = dice.either(13);
        this.rod(j % 2 ? straw : rope, 1.9, [x - 31, 29, v], [x + 29, 29, v + dice.either(3)]);
      }
    }
    for (let i = 0; i < 23; i++) {
      const y = (i - 11) * 2.45;
      this.rod(i % 3 ? straw : chaff, 2.3, [-39 + dice.either(6), y, 40],
        [39 + dice.either(6), y + dice.either(5), 40]);
    }
    for (const x of [-23, 23]) {
      this.block(dark, x, 0, 0, 4, 63, 43, 1);
      this.rod(oak, 2, [x, -29, 43], [x, 29, 43]); this.orb(dark, x, 8, 44, 3.2);
    }
  }
  private manger(): void {
    for (const x of [-72, 72]) {
      for (const y of [-36, 36]) { this.rod(dark, 5, [x, y, 3], [x, -y, 60]); }
      this.rod(iron, 4, [x - 6, 0, 32], [x + 6, 0, 32]);
    }
    this.block(dark, 0, 0, 27, 166, 10, 8);
    const { dice } = this.it;
    this.block(rope, 0, 0, 37, 139, 33, 21, 8);
    for (let i = 0; i < 51; i++) {
      const x = dice.either(61), y = dice.either(15), z = dice.between(56, 61);
      this.rod(i % 3 ? straw : chaff, 2.6, [x - 16, y, z - 5], [x + 17, y + dice.either(9), z + 5], 1.4);
    }
    for (const y of [-33, 33]) {
      for (let i = -4; i <= 4; i++) { this.rod(wood, 3, [16 * i, y, 55], [16 * i, 0, 31]); }
      this.block(oak, 0, y, 52, 172, 8, 9, 2);
    }
  }
  private trough(): void {
    this.block(dark, 0, 0, 8, 168, 60, 7);
    for (const y of [-29, 29]) {
      for (const z of [13, 28]) { this.block(oak, 0, y, z, 170, 6, 14, 1); }
      this.block(wood, 0, y, 41, 178, 8, 5, 1);
    }
    for (const x of [-84, 84]) { this.block(wood, x, 0, 9, 8, 58, 37, 2); }
    this.block(water, 0, 0, 34, 162, 53, 2);
    for (const x of [-62, 62]) {
      this.block(dark, x, 0, 0, 17, 77, 13, 2);
      for (const y of [-33, 33]) {
        this.block(iron, x, y, 9, 8, 4, 36);
        this.orb(sand, x, y * 1.07, 34, 2.1);
      }
    }
    for (const [x, y, len] of [[-56, -7, 25], [-46, -1, 12], [16, 11, 28], [32, 5, 18]] as const) {
      this.rod(glint, 1.2, [x, y, 36], [x + len, y, 36]);
    }
  }
  private wellhouse(): void {
    this.well();
    // A shallow slate roof over the windlass. Leave the near half of the curb open to the bucket.
    this.scale = 1;
    for (const x of [-78, 78]) {
      this.block(dark, x, -15, 0, 15, 19, 172, 2);
      this.block(stone, x, -15, 0, 19, 23, 22, 3);
      this.block(oak, x, -24, 168, 15, 99, 10);
      for (const y of [-60, 12]) { this.rod(oak, 5, [x, -15, 132], [x, y, 169]); }
    }
    for (const x of [-78, 78]) {
      for (const side of [-1, 1]) { this.rod(oak, 5, [x, -23, 201], [x, -23 + side * 44, 176]); }
    }
    for (const side of [-1, 1]) {
      this.block(dark, 0, -23 + side * 44, 176, 187, 12, 9, 2);
      for (let i = 0; i < 5; i++) {
        for (let j = -4; j <= 4; j++) {
          const tile: Colour = (i + j) % 3 ? [52, 90, 99] : [61, 101, 108];
          this.block(tile, j * 21, -23 + side * (5 + i * 11), 199 - i * 5, 20.7, 14, 8, 1);
        }
      }
    }
    this.rod(iron, 6, [-97, -23, 206], [97, -23, 206]);
  }
  private well(): void {
    this.scale = Math.min(this.it.box[2], this.it.box[3], 1.6);
    this.turn(stone, 0, 0, 0, 41, 40, 41, 40, 31, 5, 31);
    this.turn(water, 0, 0, 25, 32, 25, 0);
    for (let i = 0; i < 12; i++) {
      this.angle = i * Math.PI / 6;
      this.block(i % 2 ? sand : [174, 157, 127], 0, 37, 39, 19, 14, 9, 2);
      for (const j of [0, 1, 2]) {
        this.block((i + j * 2) % 3 ? stone : [166, 154, 133], 0, 38, j * 13, 21, 7, 13, 1.3);
        this.angle += Math.PI / 12;
      }
    }
    this.align();
    for (const x of [-37, 37]) {
      this.block(oak, x, 0, 46, 9, 13, 60, 3);
      this.block(iron, x, 0, 85, 11, 15, 10, 1);
    }
    this.rod(dark, 5, [-44, 0, 90], [46, 0, 90]);
    for (let i = -3; i <= 3; i++) { this.rod(i % 2 ? rope : straw, 9, [i * 4 - 2, 0, 90], [i * 4 + 2, 0, 90]); }
    this.rod(rope, 1.55, [0, 8, 90], [0, 8, 62]);
    this.turn(oak, 0, 8, 30, 11, 48, 14, 48, 11, 39, 10, 39, 0);
    this.turn(iron, 0, 8, 43, 14, 46, 15, 46, 12);
    this.turn(water, 0, 8, 43, 11, 43, 0);
    for (const x of [-13, 13]) { this.rod(iron, 1.5, [x, 8, 45], [0, 8, 62]); }
    this.rod(iron, 3, [44, 0, 90], [44, 9, 75]);
    this.rod(wood, 3.5, [44, 9, 75], [49, 9, 75]);
  }
  private handcart(): void {
    this.angle += 0.075;
    this.rod(iron, 4, [-32, -47, 28], [-32, 47, 28]);
    for (const y of [-39, 39]) {
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6, b = a + Math.PI / 6, x = -32 + 25 * Math.cos(a), z = 28 + 25 * Math.sin(a);
        this.rod(dark, 4, [x, y, z], [-32 + 25 * Math.cos(b), y, 28 + 25 * Math.sin(b)]);
        if (!(i % 2)) { this.rod(wood, 2, [-32, y, 28], [x, y, z]); }
      }
      this.rod(oak, 7, [-32, y - 6, 28], [-32, y + 6, 28]);
      for (const z of [37, 49]) { this.block(oak, -26, y * 0.74, z, 104, 5, 10, 1); }
      this.block(wood, 42, y * 0.6, 28, 104, 6, 7);
      this.block(dark, 84, y * 0.6, 28, 19, 7, 8, 2);
      this.block(dark, 13, y * 0.6, 0, 7, 7, 30);
      for (const x of [-75, 22]) { this.block(dark, x, y * 0.74, 33, 7, 8, 29, 2); }
    }
    this.block(dark, -26, 0, 30, 104, 60, 7);
    for (const y of [-18, 0, 18]) { this.block(wood, -26, y, 37, 97, 17, 2, 1); }
    for (const x of [-75, 23]) { this.block(oak, x, 0, 37, 6, 55, 21); }
  }
}
