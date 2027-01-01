import type { Colour } from './brush';
import { Solid } from './solid';

export type WaysideForm = 'stump' | 'sapling' | 'amphora' | 'aloe' | 'cairn' | 'sledge' | 'slag' | 'kiln'
  | 'trap' | 'mooring' | 'cluster' | 'lamp';
const wood: Colour = [117, 74, 44], pine: Colour = [192, 139, 76], steel: Colour = [90, 99, 111];
const green: Colour = [53, 119, 77], jade: Colour = [104, 165, 112], clay: Colour = [178, 85, 50];
const pale: Colour = [226, 210, 171], black: Colour = [50, 44, 48], snow: Colour = [205, 225, 234];
const gold: Colour = [232, 167, 62], blue: Colour = [59, 120, 152];

export class Wayside extends Solid {
  paint(form: WaysideForm): void {
    this.angle = (this.it.facing - 1) * Math.PI / 2;
    this[form](); this.finish();
  }
  private stump(): void {
    this.turn(wood, 0, 0, 0, 32, 10, 22, 32, 23, 32, 0);
    this.turn(pine, 0, 0, 33, 19, 33, 0);
    this.block(steel, -4, 0, 31, 19, 5, 11);
    this.rod(wood, 3, [2, 0, 39], [33, 4, 81]);
  }
  private sapling(): void {
    this.turn(clay, 0, 0, 0, 15, 28, 25, 29, 0);
    this.rod(wood, 4, [0, 0, 28], [0, 0, 87]);
    for (const [x, y, z] of [[-16, 0, 69], [16, 4, 77], [0, -6, 94]] as const) {
      this.orb(x ? green : jade, x, y, z, 21, 19, 26);
    }
  }
  private amphora(): void {
    this.turn(clay, 0, 0, 0, 12, 36, 27, 48, 24, 56, 12, 67, 12, 67, 8, 56, 8);
    for (const z of [37, 43]) { this.turn(pale, 0, 0, z, 27, z + 3, 27); }
    for (const x of [-1, 1]) {
      this.rod(clay, 3, [x * 21, 0, 43], [x * 32, 0, 60]);
      this.rod(clay, 3, [x * 32, 0, 60], [x * 10, 0, 63]);
    }
  }
  private aloe(): void {
    this.turn(blue, 0, 0, 0, 17, 22, 29, 25, 29, 25, 0);
    this.turn(gold, 0, 0, 18, 28, 21, 29);
    for (let i = 0; i < 11; i++) {
      const t = i * 2.4, r = 36 - 2 * i;
      this.rod(i % 2 ? jade : green, 8, [0, 0, 24], [r * Math.cos(t), r * Math.sin(t), 37 + i * 4], 0);
    }
  }
  private cairn(): void {
    for (let i = 0; i < 4; i++) {
      this.orb(steel, 3 * (-1) ** i, 0, 10 + i * 17, 34 - i * 6, 27 - i * 4, 11);
      this.orb(snow, 0, 0, 17 + i * 17, 32 - i * 6, 25 - i * 4, 6);
    }
  }
  private sledge(): void {
    for (const x of [-20, 20]) {
      this.block(steel, x, 0, 0, 6, 68, 10); this.rod(wood, 3, [x, 30, 6], [x, 41, 23]);
    }
    for (let j = -2; j <= 2; j++) { this.block(pine, 0, j * 12, 10, 54, 10, 5); }
    this.block(clay, 0, -5, 15, 39, 38, 19);
    this.block(pale, 0, -5, 15, 5, 39, 20);
  }
  private slag(): void {
    for (const [x, y, z] of [[-20, -5, 51], [0, -12, 85], [17, 6, 41], [-6, 14, 28]] as const) {
      this.rod(black, 17, [x, y, 0], [x, y, z], 14);
      this.turn(steel, x, y, z, 13, z + 1, 0);
    }
  }
  private kiln(): void {
    this.turn(black, 0, 0, 0, 34, 26, 34, 52, 14, 64, 14, 64, 8, 52, 8);
    for (const z of [12, 24]) { this.turn(clay, 0, 0, z, 35, z + 4, 35); }
    this.block(steel, 0, 34, 3, 24, 5, 21); this.block(black, 0, 37, 5, 19, 3, 16);
  }
  private trap(): void {
    for (let i = 0; i < 14; i++) {
      const t = i * Math.PI / 7, x = Math.cos(t), y = Math.sin(t);
      this.rod(pine, 2.5, [32 * x, 32 * y, 0], [15 * x, 15 * y, 51]);
    }
    for (const z of [3, 24, 45]) { this.turn(wood, 0, 0, z, 35 - z / 3, z + 4, 34 - z / 3); }
    this.turn(pine, 0, 0, 50, 17, 52, 17, 52, 12, 41, 8);
  }
  private mooring(): void {
    this.turn(wood, 0, 0, 0, 19, 62, 19, 63, 0);
    for (let z = 21; z < 45; z += 7) { this.turn(pine, 0, 0, z, 21, z + 3, 25, z + 7, 21); }
    this.rod(pine, 3, [20, 0, 25], [36, 20, 4]);
    this.orb(clay, 29, 21, 13, 12, 12, 15);
  }
  private cluster(): void {
    for (const [x, y, z] of [[-26, 6, 58], [6, -13, 83], [26, 5, 44], [-6, 12, 33]] as const) {
      this.rod(blue, 11, [x / 2, y / 2, 2], [x, y, z - 16]);
      this.rod(snow, 11, [x, y, z - 16], [x * 1.2, y, z], 0);
    }
  }
  private lamp(): void {
    this.turn(black, 0, 0, 0, 31, 12, 31, 16, 23, 52, 23, 56, 29, 62, 29, 62, 0);
    this.surface.glows = !this.by.cold;
    this.turn(this.by.cold ? steel : [255, 210, 107], 0, 0, 62, 18, 96, 18, 96, 0);
    this.surface.glows = false;
    for (const x of [-14, 14]) { this.block(black, x, 9, 62, 4, 19, 34); }
    this.turn(steel, 0, 0, 96, 23, 109, 5, 109, 0);
  }
}
