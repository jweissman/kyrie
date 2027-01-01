import type { Motif } from '../prop-patterns';
import type { Colour } from './brush';
import type { Vertex } from './surface';
import { ThingBrush } from './thing-brush';
import { Handwork } from './handwork';

const gold: Colour = [224, 157, 52], bright: Colour = [255, 217, 126], brass: Colour = [149, 83, 28];
const ink: Colour = [41, 36, 44], blue: Colour = [31, 71, 119], red: Colour = [161, 34, 39];
const paper: Colour = [222, 197, 148], chalk: Colour = [245, 234, 205], wood: Colour = [113, 61, 34];
const silver: Colour = [158, 183, 191], jade: Colour = [23, 149, 111], tau = Math.PI * 2;

// Loose pieces and their smaller counterparts on a worktable. All dimensions here fit inside one square.
export class Treasury extends Handwork {
  protected piece(kind: Motif): boolean {
    switch (kind) {
      case 'ruby': case 'jewel': case 'sapphire': this.cut(kind); break;
      case 'chart': case 'plan': case 'stars': case 'folded': case 'slate': this.sheet(kind); break;
      case 'tally': case 'coins': case 'crown': case 'jar': case 'bell': case 'necklace':
      case 'compass': case 'frame': case 'cog': case 'shell': case 'mask': this[kind](); break;
      case 'quill': case 'feather': this.feather(kind === 'feather'); break;
      case 'orb': case 'mirror': case 'plate': this.round(kind); break;
      case 'ring': case 'hoop': this.band(kind === 'ring'); break;
      default: return this.implement(kind);
    }
    return true;
  }
  private sheet(kind: 'plan' | 'chart' | 'stars' | 'folded' | 'slate'): void {
    const folded = kind === 'folded', framed = kind === 'slate', h = folded ? 47 : 64;
    const face = framed ? ink : kind === 'stars' ? blue : paper;
    this.block(framed ? wood : [145, 106, 68], 0, 0, 0, 75, h, 4);
    this.block(face, 0, 0, 4, 69, h - 5, 1);
    if (folded) {
      for (const x of [-33, 33]) { this.rod(wood, 1.2, [x, -20, 6], [0, 6, 6]); }
      this.turn(red, 0, 6, 5, 9, 8, 9, 8, 0);
      this.turn(gold, 0, 6, 8, 5, 9, 5, 9, 3);
    } else if (framed) {
      for (const y of [-16, -7, 2]) { this.block(chalk, -7, y, 5, 39 - y, 2, 1); }
      this.rod(chalk, 3, [3, 22, 7], [26, 10, 7]);
    } else if (kind === 'stars') {
      const path: Vertex[] = [[-27, 9, 7], [-13, -15, 7], [-4, 1, 7], [7, 9, 7], [24, -18, 7]];
      for (const [i, p] of path.entries()) {
        if (i) { this.rod(silver, 1.3, path[i - 1]!, p); }
        this.orb(bright, ...p, i === 1 ? 5 : 3.3);
      }
    } else {
      for (const x of [-33, 33]) { this.rod([199, 158, 95], 5, [x, -33, 5], [x, 33, 5]); }
      if (kind === 'plan') {
        this.block(wood, 0, 0, 5, 41, 44, 1); this.block(paper, 0, 0, 6, 35, 38, 1);
        this.block(wood, -8, 0, 7, 18, 3, 1); this.block(wood, 2, -10, 7, 3, 20, 1);
      } else {
        this.rod(blue, 2.4, [-7, -29, 6], [-15, 2, 6]); this.rod(blue, 2.4, [-15, 2, 6], [8, 27, 6]);
        for (const k of [-1, 1]) { this.rod(red, 2.5, [6, -10 + k * 8, 7], [22, -10 - k * 8, 7]); }
      }
    }
  }
  private tally(): void {
    this.block(wood, 0, 0, 0, 75, 32, 9);
    this.block([185, 128, 71], 0, 0, 9, 75, 32, 2);
    for (const x of [-24, -12, 0, 12]) { this.block(ink, x, -4, 11, 4, 23, 1); }
    this.rod(ink, 2, [-30, 9, 12], [19, -12, 12]);
    this.orb(brass, 29, 0, 11, 4);
  }
  private jar(): void {
    this.turn([32, 104, 107], 0, 0, 0, 15, 7, 21, 32, 21, 41, 12, 48, 12, 48, 0);
    this.turn(paper, 0, 0, 13, 22, 25, 22);
    this.turn(brass, 0, 0, 41, 15, 47, 15, 49, 12, 49, 0);
    this.turn(red, 0, 0, 49, 13, 53, 12, 53, 0);
    this.orb(bright, -3, -3, 53, 4);
  }
  private coins(): void {
    for (const [x, y, n] of [[-17, -7, 5], [14, 5, 3], [-15, 22, 1], [16, -23, 1]] as const) {
      for (let j = 0; j < n; j++) {
        const z = j * 4;
        this.turn(brass, x, y, z, 12, z + 3, 12);
        this.turn(gold, x, y, z + 3, 13, z + 4, 12, z + 4, 0);
      }
      this.turn(bright, x, y, n * 4, 12, n * 4 + 1, 10, n * 4 + 1, 9);
      this.orb(brass, x, y, n * 4, 5, 5, 1);
    }
  }
  private cut(kind: 'ruby' | 'jewel' | 'sapphire'): void {
    const c: Colour = kind === 'ruby' ? [212, 28, 55] : kind === 'jewel' ? jade : [39, 108, 211];
    const sides = kind === 'ruby' ? 6 : 8, ring: Vertex[] = [], table: Vertex[] = [];
    for (let i = 0; i < sides; i++) {
      const a = tau * (i + (kind === 'jewel' ? 0.5 : 0)) / sides, x = Math.cos(a), y = Math.sin(a);
      ring.push(this.point(26 * x, 32 * y, 9));
      table.push(this.point(14 * x, 16 * y, 21));
    }
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const glint = ThingBrush.between(c, chalk, i % 3 ? 0.14 : 0.47);
      this.surface.triangle(ThingBrush.of3(c, i % 2 ? 0.91 : 0.63), ring[i]!, ring[j]!, table[i]!);
      this.surface.triangle(glint, table[i]!, table[j]!, ring[j]!);
      this.surface.triangle(c, ring[i]!, ring[j]!, this.point(0, 0, 0));
      this.surface.triangle(c, table[i]!, table[j]!, this.point(0, 0, 21));
    }
    this.rod(chalk, 1.9, [-16, -11, 18], [-5, -15, 22]);
  }
  private band(ring: boolean): void {
    this.turn(brass, 0, 0, 0, 18, 8, 18, 8, 25, 0, 25);
    this.turn(gold, 0, 0, 5, 26, 9, 25, 10, 18, 5, 18);
    if (ring) {
      this.turn(brass, 0, -22, 6, 12, 14, 12, 14, 0);
      this.orb(jade, 0, -22, 15, 10, 10, 7); this.orb(chalk, -4, -24, 21, 2.7);
    } else {
      for (let i = 0; i < 8; i++) {
        const t = i * tau / 8;
        this.orb(i % 2 ? red : bright, 22 * Math.cos(t), 22 * Math.sin(t), 10, 4);
      }
    }
  }
  private necklace(): void {
    for (let i = 0; i < 21; i++) {
      const t = i * tau / 21;
      this.orb(i % 3 ? bright : chalk, 31 * Math.cos(t), 26 * Math.sin(t) - 7, 5, 4.8);
    }
    this.turn(brass, 0, 24, 0, 13, 6, 13, 6, 0); this.orb([84, 179, 213], 0, 24, 7, 10, 10, 6);
  }
  private crown(): void {
    this.turn(brass, 0, 0, 0, 27, 18, 29, 18, 24, 0, 22);
    this.turn(gold, 0, 0, 3, 28, 7, 28, 7, 26);
    for (let i = 0; i < 8; i++) {
      const t = i * tau / 8, x = Math.cos(t), y = Math.sin(t);
      this.rod(gold, 8, [26 * x, 26 * y, 16], [31 * x, 31 * y, 35], 1);
      this.orb(bright, 31 * x, 31 * y, 35, 4);
      this.orb(i % 2 ? jade : red, 29 * x, 29 * y, 14, 4);
    }
  }
  private compass(): void {
    this.turn(brass, 0, 0, 0, 32, 8, 32, 9, 0);
    this.turn(gold, 0, 0, 8, 33, 13, 32, 13, 27, 9, 27);
    this.turn(ink, 0, 0, 10, 27, 10, 0);
    for (let i = 0; i < 12; i++) {
      const t = i * tau / 12;
      this.rod(bright, 1.3, [21 * Math.cos(t), 21 * Math.sin(t), 11], [27 * Math.cos(t), 27 * Math.sin(t), 11]);
    }
    for (const s of [-1, 1]) {
      this.rod(s === 1 ? red : chalk, 6, [0, 0, 14], [19 * s, -18 * s, 14], 0.2);
    }
    this.orb(gold, 0, 0, 18, 4);
  }
  private round(kind: 'orb' | 'mirror' | 'plate'): void {
    if (kind === 'orb') {
      this.turn(brass, 0, 0, 0, 27, 6, 27, 11, 18, 17, 23);
      this.orb(blue, 0, 0, 27, 24, 24, 16);
      this.orb([106, 195, 203], -8, -4, 39, 10, 8, 4);
      this.orb(chalk, -10, -7, 43, 4);
      return;
    }
    const mirror = kind === 'mirror', y = mirror ? -11 : 0, r = mirror ? 25 : 35;
    this.turn(mirror ? brass : blue, 0, y, 0, r - 8, 8, r, 10, r, 10, r - 4, 6, r - 8, 6, 0);
    this.turn(mirror ? silver : paper, 0, y, 8, r - 5, 8, 0);
    this.turn(gold, 0, y, 10, r, 11, r - 2, 11, r - 4);
    if (mirror) {
      this.rod(brass, 5.5, [0, 10, 5], [0, 38, 5]); this.orb(gold, 0, 38, 6, 7);
      this.rod(chalk, 2, [-13, y + 3, 9], [3, y - 14, 9]);
    } else { this.turn(blue, 0, y, 9, 21, 9, 18); }
  }
  private bell(): void {
    this.turn(brass, 0, 0, 0, 30, 4, 30, 16, 21, 38, 15, 43, 6, 43, 0);
    this.turn(gold, 0, 0, 3, 31, 8, 30, 9, 24);
    this.turn(wood, 0, 0, 42, 6, 59, 5, 59, 0);
    this.orb(gold, 0, 0, 59, 7);
  }
  private cog(): void {
    this.turn(brass, 0, 0, 0, 28, 8, 28, 8, 18, 0, 18);
    this.turn(gold, 0, 0, 8, 27, 9, 23);
    for (let i = 0; i < 12; i++) {
      const t = i * tau / 12, x = Math.cos(t), y = Math.sin(t);
      this.rod(brass, 5, [25 * x, 25 * y, 5], [36 * x, 36 * y, 5]);
      if (!(i % 3)) { this.rod(brass, 3, [0, 0, 4], [x * 21, y * 21, 4]); }
    }
    this.turn(brass, 0, 0, 0, 9, 11, 9, 11, 5, 3, 5);
  }
  private frame(): void {
    this.block(wood, 0, 0, 0, 68, 80, 7);
    this.block(gold, 0, 0, 7, 65, 77, 2);
    this.block(blue, 0, 0, 9, 54, 66, 1);
    this.turn(bright, 10, -14, 10, 8, 10, 0);
    this.surface.triangle(jade, this.point(-26, 29, 11), this.point(-11, -6, 11), this.point(19, 29, 11));
    this.surface.triangle(silver, this.point(-19, 30, 12), this.point(17, 2, 12), this.point(26, 30, 12));
  }
  private shell(): void {
    for (let i = -4; i <= 4; i++) {
      const t = i * 0.23;
      this.rod(i % 2 ? [217, 132, 88] : paper, 2, [i * 2, 27, 4],
        [35 * Math.sin(t), 5 - 33 * Math.cos(t), 9], 6);
    }
  }
  private feather(flame: boolean): void {
    const c: Colour = flame ? [224, 69, 28] : silver;
    for (let i = 0; i < 12; i++) {
      const a = i * 4 - 17, w = 11 * Math.sin(i * 0.25 + 0.26);
      for (const s of [-1, 1]) {
        this.rod(s === 1 ? c : flame ? gold : chalk, 3.4, [a, -a, 5], [a + 8 + w * s, -a - 8 + w * s, 4], 0.5);
      }
    }
    this.rod(bright, 2, [-34, 35, 3], [31, -31, 8], 1);
  }
  private mask(): void {
    this.orb(paper, 0, -5, 9, 28, 29, 10);
    this.orb(paper, 0, 11, 9, 21, 24, 10);
    for (const x of [-12, 12]) {
      this.rod(gold, 3, [0, -14, 20], [x, -22, 16], 5);
      this.rod(gold, 5, [x, -22, 16], [x * 2, -14, 14], 2);
      this.rod(ink, 4, [x * 0.48, -2, 19], [x * 1.68, -8, 17], 1);
      this.rod(brass, 1.5, [x, 4, 18], [x * 1.43, 12, 16]);
    }
    this.orb(red, 0, -20, 18, 5);
    this.rod(chalk, 2, [0, -5, 18], [0, 10, 23], 5);
    this.orb(red, 0, 21, 18, 7, 2.6, 2);
  }
}
