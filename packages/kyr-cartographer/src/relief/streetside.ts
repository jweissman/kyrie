import type { StreetPiece } from '../street';
import type { Colour } from './brush';
import { BackLane } from './back-lane';

const iron: Colour = [54, 56, 61], pewter: Colour = [152, 155, 147], oak: Colour = [142, 81, 43];
const chestnut: Colour = [86, 47, 31], brass: Colour = [219, 154, 66], gilt: Colour = [255, 213, 104];
const paper: Colour = [240, 214, 158], red: Colour = [183, 42, 42], stone: Colour = [147, 132, 115];
const pale: Colour = [208, 193, 163], slate: Colour = [42, 68, 81], leaf: Colour = [61, 116, 64];

export class Streetside extends BackLane {
  paint(kind: Exclude<StreetPiece, 'wellhouse' | 'rainbarrel'>): void {
    this.align(kind === 'runnel' ? 'deep' : 'wide');
    this[kind]();
    this.finish();
  }
  private noticeboard(): void {
    for (const x of [-79, 79]) {
      this.block(chestnut, x, 0, 0, 15, 19, 151, 2);
      this.block(iron, x, 0, 0, 19, 22, 15, 2);
      this.rod(oak, 4, [x, 0, 25], [x * 0.62, 0, 53]);
    }
    for (let i = 0; i < 7; i++) {
      this.block(i % 2 ? oak : [129, 72, 42], (i - 3) * 21, 0, 51, 20, 10, 94);
    }
    for (const z of [48, 139]) { this.block(chestnut, 0, 0, z, 176, 17, 10, 2); }
    this.bill(-49, 74, 36, 55);
    this.bill(0, 61, 49, 72);
    this.bill(48, 85, 29, 36);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        this.block(i === 1 ? [61, 93, 103] : slate, 0, s * (5 + 9 * i), 157 - i * 5, 190, 12, 7, 1);
      }
    }
    this.block(oak, 0, 0, 162, 194, 9, 6, 2);
  }
  private bill(x: number, z: number, w: number, h: number): void {
    this.block(x ? paper : [247, 231, 192], x, 7, z, w, 3, h);
    this.orb(iron, x, 9, z + h - 4, 2.6);
    for (let i = 0; i < h / 10 - 1; i++) {
      this.block(i ? chestnut : red, x, 9, z + h - 11 - 7 * i, w * (i % 2 ? 0.46 : 0.73), 1, i ? 1.8 : 3.5);
    }
    if (!x) {
      this.block(red, 7, 9, z - 10, 6, 2, 25);
      this.orb(red, 7, 11, z + 5, 9, 4, 9);
      this.orb(brass, 7, 15, z + 5, 3);
    }
  }
  private hitchrail(): void {
    for (const x of [-74, 74]) {
      this.block(oak, x, 0, 0, 17, 19, 87, 2);
      this.block(iron, x, 0, 0, 20, 21, 14, 2);
      this.block(iron, x, 0, 84, 20, 21, 7, 2);
      this.orb(brass, x, 0, 91, 4);
    }
    this.block(chestnut, 0, 0, 64, 186, 14, 14, 3);
    for (const x of [-39, 39]) {
      this.orb(iron, x, 8, 71, 5);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6, b = a + Math.PI / 6;
        this.rod(pewter, 2, [x + 11 * Math.cos(a), 11, 60 + 11 * Math.sin(a)],
          [x + 11 * Math.cos(b), 11, 60 + 11 * Math.sin(b)]);
      }
    }
    const hemp: Colour = [214, 162, 93];
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, b = a + Math.PI / 8;
      this.rod(hemp, 2.7, [-39 + 14 * Math.cos(a), 14, 31 + 22 * Math.sin(a)],
        [-39 + 14 * Math.cos(b), 14, 31 + 22 * Math.sin(b)]);
    }
    this.rod(hemp, 3, [-40, 14, 51], [-25, 19, 24]);
    this.orb(hemp, -39, 14, 50, 5);
  }
  private mountingblock(): void {
    for (let i = 0; i < 3; i++) {
      this.block(stone, 0, -13 * i, i * 18, 76, 80 - i * 26, 16, 4);
      this.block(pale, 0, -13 * i, i * 18 + 15, 80, 82 - i * 26, 4, 2);
    }
  }
  private bootscraper(): void {
    this.block(stone, 0, 0, 0, 76, 42, 8, 4);
    this.block(pale, 0, 0, 7, 73, 40, 4, 2);
    for (const x of [-24, 24]) {
      this.turn(iron, x, 0, 11, 8, 14, 8, 18, 4, 34, 4);
      this.orb(iron, x, 0, 35, 6);
      this.orb(brass, x, 0, 40, 3);
    }
    this.block(iron, 0, 0, 17, 45, 5, 12);
    this.block(pewter, 0, 0, 28, 44, 5, 2);
  }
  private flowerbox(): void {
    for (const x of [-70, 70]) { this.block(chestnut, x, 0, 0, 14, 50, 9); }
    this.block(oak, 0, 0, 8, 178, 46, 28, 3);
    this.block(chestnut, 0, 0, 35, 182, 50, 6, 2);
    for (const x of [-70, 0, 70]) { this.block(iron, x, 0, 8, 7, 48, 28); }
    for (let i = 0; i < 13; i++) {
      const x = (i - 6) * 13, y = i % 2 ? 9 : -9, z = 46 + this.it.dice.between(0, 11);
      this.orb(leaf, x, y, z - 5, 15, 14, 13);
      this.orb([116, 152, 60], x + 4, y - 6, z + 3, 9, 9, 7);
      if (i % 4 === 1) {
        this.orb(leaf, x - 5, 21, z - 10, 8, 8, 9);
        this.orb([108, 147, 64], x + 2, 26, z - 17, 6, 5, 10);
      }
      if (i === 5 || i === 9) { continue; }
      this.orb(i % 4 ? red : paper, x, y, z + 11, 9, 8, 9);
      this.orb(i % 4 ? [252, 96, 79] : gilt, x - 3, y, z + 17, 5);
    }
  }
  private streetshrine(): void {
    this.block(stone, 0, 0, 0, 178, 80, 11, 4);
    this.block(pale, 0, -6, 10, 155, 61, 15, 3);
    this.block(stone, 0, -20, 24, 134, 32, 103);
    this.block([27, 55, 89], 0, -2, 49, 108, 6, 85);
    for (const s of [-1, 1]) {
      this.turn(pale, s * 62, 8, 24, 13, 36, 13, 42, 8, 112, 8, 119, 13, 129, 13);
      this.turn(brass, s * 62, 8, 107, 10, 114, 10);
      this.rod(slate, 10, [0, 9, 174], [s * 86, 9, 124]);
    }
    this.block(pale, 0, 0, 125, 161, 53, 11, 2);
    this.carve(slate, [[-74, 136, 0], [0, 178, 0], [74, 136, 0]], 10, true);
    for (let i = 0; i < 8; i++) {
      this.block([51, 104, 112], 0, -6, 134 + i * 5, 163 - i * 19, 49, 6, 1);
    }
    for (const s of [-1, 1]) { this.rod(brass, 3, [0, 20, 178], [s * 86, 20, 128]); }
    for (let j = 0; j < 12; j++) {
      const a = j * Math.PI / 6, x = Math.cos(a), z = Math.sin(a), r = j % 2 ? 31 : 40;
      this.rod(gilt, 4, [x * 16, 5, 86 + z * 16], [x * r, 5, 86 + z * r], 1);
    }
    this.orb(brass, 0, 6, 86, 21, 6, 21);
    this.orb(gilt, 0, 10, 86, 16, 5, 16);
    this.block(stone, 0, 3, 24, 94, 31, 17, 2);
    this.block(pale, 0, 6, 40, 111, 49, 9, 2);
    for (const x of [-41, -25, 25, 41]) {
      const h = Math.abs(x) === 41 ? 24 : 15;
      this.turn(paper, x, 20, 49, 5, 49 + h, 5, 49 + h, 0);
      this.orb(gilt, x, 20, 53 + h, 3, 3, 6);
    }
  }
}
