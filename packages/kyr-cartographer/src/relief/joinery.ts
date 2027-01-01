import { Sockets } from '../sockets';
import type { Side } from '../plan-types';
import { PlanSolids } from '../plan-solids';
import type { StructureThing } from '../structure-types';
import type { Colour } from './brush';
import { Solid } from './solid';
import type { Placed, ThingBrush } from './thing-brush';

const oak: Colour = [145, 86, 46], dark: Colour = [76, 45, 29], edge: Colour = [193, 131, 72];
const iron: Colour = [57, 59, 64], brass: Colour = [224, 171, 78], paper: Colour = [229, 205, 154];
const leather: Colour[] = [[157, 48, 34], [49, 104, 99], [185, 107, 42], [94, 58, 77], [101, 118, 67], [197, 155, 99]];

interface Bay { outside: boolean; left: number; width: number; floor: number; height: number; depth: number }

// Uprights, boards and the clear space between them. A fitting supplies the contents of each opening.
// The long axis follows the run of squares, even on plans that give the end as the facing.
export class Joinery extends Solid {
  private static readonly pieces = ['handrail', 'shelf', 'scrollrack', 'nestboxes', 'rack', 'seat', 'stool',
    'chest', 'crate', 'barrel'] as const;
  static paint(kind: StructureThing, it: Placed, by: ThingBrush, crockery = false): boolean {
    const name = kind === 'bench' ? 'seat' : kind, piece = this.pieces.find(p => p === name);
    if (!piece) { return false; }
    const { box: at, across } = it, [, , w, h] = at;
    const facing = w === h || across === !!(it.facing % 2) ? it.facing as Side : across ? 1 : 2;
    const [x, y, a, b] = PlanSolids.foot({ kind, at, facing });
    const f = new Joinery(it, by);
    f.centre = [x + a / 2, y + b / 2];
    f.angle = (facing - 1) * Math.PI / 2;
    const width = 100 * (facing % 2 ? a : b);
    if (crockery) { f.bays(width, 30, [Math.ceil(width / 108), 2, 31], bay => f.crocks(bay)); }
    else { f[piece](width); }
    f.finish();
    return true;
  }
  // Posts on the two abutments and between them, with a pegged rail and a low stringer.
  private handrail(width: number): void {
    const half = width / 2 - 9, bays = Math.max(1, Math.ceil(half / 105));
    for (let i = 0; i <= bays; i++) {
      const x = half * (2 * i / bays - 1);
      this.block(dark, x, 0, 0, 18, 18, 13);
      this.block(oak, x, 0, 13, 14, 14, 60);
      this.block(iron, x, 0, 62, 15, 15, 5);
      this.block(edge, x, 0, 73, 19, 19, 8, 3);
      this.orb(brass, x, 0, 81, 3);
      if (i === bays) { continue; }
      const right = x + 2 * half / bays;
      const [left, , span] = Sockets.between({ at: [x + 7, 0], side: 0, wide: 8, seat: 4 },
        { at: [right - 7, 0], side: 2, wide: 8, seat: 4 });
      this.block(dark, left + span / 2, 0, 7, span, 13, 15);
      this.block(oak, left + span / 2, 0, 55, span, 8, 10);
      this.block(edge, left + span / 2, 0, 65, span, 10, 4, 1);
    }
  }
  private posts(width: number, depth: number, height: number, size: number): void {
    for (const x of [(size - width) / 2, (width - size) / 2]) {
      for (const y of [(size - depth) / 2, (depth - size) / 2]) {
        this.block(dark, x, y, 0, size, size, 3);
        this.block(dark, x, y, height - 3, size, size, 3);
        this.block(oak, x, y, 3, size, size, height - 6);
      }
    }
  }
  private bays(width: number, depth: number, [columns, rows, height]: [number, number, number],
    fill: (bay: Bay) => void): void {
    const pitch = (width - 10) / columns, rise = height + 4, top = 9 + rows * rise;
    for (let i = 0; i <= columns; i++) {
      const x = (i - columns / 2) * pitch;
      for (const y of [3 - depth / 2, depth / 2 - 3]) {
        this.block(oak, x, y, 6, 6, 6, top - 6);
        this.block(edge, x, y, top - 6, 7, 7, 2);
        this.block(dark, x, y, 0, 8, 8, 6);
      }
      if (i === columns) { break; }
      // House the board halfway into each upright. Its lip and contents stop at the inner faces.
      const a = Sockets.edge([x - 3, -depth / 2, 6, depth], 0, depth - 2, 3);
      const b = Sockets.edge([x + pitch - 3, -depth / 2, 6, depth], 2, depth - 2, 3);
      const [start, , span, deep] = Sockets.between(a, b), middle = start + span / 2;
      const left = a.at[0], clear = b.at[0] - left;
      for (let j = 0; j < rows; j++) {
        const floor = 9 + j * rise;
        this.block(dark, middle, 0, floor - 4, span, deep, 4);
        for (const side of [-1, 1]) {
          this.block(edge, middle, side * depth / 2, floor - 2, clear, 2, 2);
        }
        fill({ outside: i === 0 || i === columns - 1, left, width: clear, floor, height, depth });
      }
    }
    this.block(dark, 0, 0, top - 4, width - 2, depth + 1, 4);
    this.block(oak, 0, 0, top, width, depth + 2, 3);
    for (let i = 0; i < columns; i++) {
      const x = (i + 0.5 - columns / 2) * pitch;
      this.block(dark, x, 0, top + 3, pitch - 5, depth - 8, 0.6);
      this.block([161, 97, 54], x, 0, top + 3.6, pitch - 8, depth - 11, 1.2);
    }
    for (const y of [-1, 1]) { this.block(edge, 0, y * depth / 2, top + 3, width, 2, 1); }
  }
  private crocks({ left, width, floor }: Bay): void {
    const clays: Colour[] = [[177, 92, 60], [156, 128, 84], [66, 126, 122]];
    const n = Math.max(1, Math.floor(width / 26)), { dice } = this.it;
    for (let i = 0; i < n; i++) {
      const x = left + width * (i + 0.5) / n;
      if (dice.next() < 0.34) {
        for (let z = floor; z < floor + 19; z += 4) {
          this.turn(paper, x, 1, z, 8, z + 4, 12, z + 4, 0);
        }
      } else {
        const c = clays[Math.floor(dice.next() * clays.length)]!;
        this.turn(c, x, 1, floor, 7, floor + 15, 11, floor + 21, 6, floor + 25, 7, floor + 25, 5, floor + 20, 5);
        this.turn(edge, x, 1, floor + 14, 11, floor + 16, 11);
      }
    }
  }
  private shelf(width: number): void {
    this.bays(width, 25, [Math.ceil(width / 106), 3, 28], bay => this.volumes(bay));
  }
  private volumes({ outside, left, width, floor, height, depth }: Bay): void {
    const { dice } = this.it, gap = dice.between(0.12, 0.29) * width;
    const n = Math.max(2, Math.round((width - gap) / 9));
    const space = Math.floor(dice.next() * (n + 1));
    let x = left, free = width - gap;
    for (let i = n; i > 0; i--) {
      if (i === space) { x += gap; }
      const w = i === 1 ? free : free / i * dice.between(0.76, 1.24);
      const h = height - dice.between(2, 10), y = depth / 2 - dice.between(2, 5);
      const c = leather[Math.floor(dice.next() * leather.length)]!;
      const mid = x + w / 2;
      x += w; free -= w;
      // One binding per shelf at either end can come free. Consume exactly the same draws for the
      // remaining books and record each departure once, in the local coordinates of the case.
      if (this.by.shed && outside && i === Math.ceil(n / 2)) {
        if (this.by.turn === undefined) {
          this.by.shed.push({ colour: c, from: [mid / 100, y / 100, (floor + h / 2) / 100] });
        }
        continue;
      }
      this.block(c, mid, y - 9.5, floor, w - 0.6, 19, h);
      if (this.by.on.unit >= 32) {
        this.block(paper, mid, y - 11, floor + 1, w - 2.5, 16.5, h - 0.7);
        if (i % 3) {
          this.block(brass, mid, y, floor + h - 6, w - 2, 1, 2);
          this.block(brass, mid, y, floor + 3, w - 2, 1, 1);
        }
        if (i === 1 || i === n) {
          this.block(brass, mid, y - 9.5, floor + h / 2 - 4, w, 8, 8);
          this.block(c, mid, y - 9.5, floor + h / 2 - 3, w + 0.5, 6, 6);
        }
      }
    }
  }
  private scrollrack(width: number): void {
    this.bays(width, 38, [Math.max(1, Math.floor((width - 10) / 39)), 2, 32], bay => {
      const { left, width: span, floor } = bay, x = left + span / 2;
      this.roll(x - 8, floor + 8);
      this.roll(x + 8, floor + 8);
      if (this.it.dice.next() > 0.35) { this.roll(x, floor + 21.85); }
    });
  }
  private roll(x: number, z: number): void {
    const y = this.it.dice.between(21, 26);
    this.rod([205, 169, 113], 8, [x, -15, z], [x, y, z]);
    this.rod([161, 48, 31], 8.5, [x, 15, z], [x, 19, z]);
    this.rod(paper, 7, [x, y, z], [x, y + 0.5, z]);
    this.rod(dark, 3, [x, y + 0.5, z], [x, y + 1, z]);
  }
  private nestboxes(width: number): void {
    this.bays(width, 36, [Math.max(1, Math.round(width / 31)), 3, 27], ({ left, width: w, floor }) => {
      const x = left + w / 2, hole = Math.min(17, w - 4), jamb = (w - hole) / 2;
      this.block([41, 28, 21], x, -16, floor, w + 6, 4, 27);
      this.block([41, 28, 21], x, 0, floor, w, 29, 1);
      for (const sign of [-1, 1]) {
        this.block(oak, x + sign * (w - jamb) / 2, 16, floor + 5, jamb, 4, 16);
        this.block(oak, x + sign * (hole / 2 - 1.5), 16, floor + 18, 3, 4, 3);
      }
      this.block(oak, x, 16, floor + 21, w, 4, 6);
      for (const u of [left - 3, left + w + 3]) { this.block(dark, u, 0, floor, 6, 24, 27); }
      this.block(edge, x, 21, floor - 3, w, 10, 3);
      this.block(oak, x, 16, floor, w, 4, 5);
    });
  }
  private rack(width: number): void {
    this.posts(width, 28, 64, 6);
    this.block(dark, 0, 0, 5, width, 26, 7);
    for (const y of [-9, 9]) { this.block(oak, 0, y, 52, width, 6, 7); }
    const n = Math.max(1, Math.floor(width / 23));
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5 - n / 2) * (width - 12) / n, z = 77 + (i % 3) * 3;
      this.rod(edge, 3, [x, 0, 12], [x, 0, z]);
      this.rod(brass, 4, [x, 0, z - 9], [x, 0, z - 6]);
      this.rod(iron, 4, [x, 0, z - 6], [x, 0, z + 2]);
      this.rod([177, 190, 194], 7, [x, 0, z], [x, 0, z + 21], 0);
    }
  }
  private seat(width: number): void {
    const n = Math.max(1, Math.ceil((width - 29) / 160));
    for (let i = 0; i <= n; i++) {
      const x = (width - 28) * (i / n - 0.5);
      for (const y of [-9, 9]) { this.turn(dark, x, y, 29, 1.8, 29.5, 1.8, 29.5, 0); }
      for (const y of [-14, 14]) { this.rod(dark, 4, [x, y, 1], [x, y * 0.6, 26]); }
      this.block(oak, x, 0, 11, 6, 26, 5);
    }
    this.block(dark, 0, 0, 12, width - 19, 4, 5);
    for (const y of [-8.5, 8.5]) { this.block(y < 0 ? oak : [165, 103, 58], 0, y, 24, width, 16, 5); }
  }
  private stool(): void {
    for (const [x, y] of [[-15, 11], [15, 11], [0, -17]] as const) {
      this.rod(dark, 4, [x, y, 1], [x * 0.7, y * 0.7, 26]);
      this.rod(oak, 2, [x * 0.9, y * 0.9, 10], [0, 0, 10]);
    }
    this.turn(oak, 0, 0, 24, 17, 26, 21, 30, 21, 32, 18, 32, 0);
    this.turn(edge, 0, 0, 32, 16, 32.5, 16, 32.5, 14);
    for (const [x, y] of [[-10, 7], [10, 7], [0, -12]] as const) { this.orb(dark, x, y, 32, 1.8); }
  }
  private chest(width: number): void {
    this.posts(width - 8, 48, 32, 8);
    this.block(dark, 0, 0, 5, width - 2, 51, 28);
    for (const z of [7, 18]) { this.block(oak, 0, 0, z, width, 52, 10); }
    for (const x of [-width * 0.32, width * 0.32]) {
      this.block(iron, x, 0, 6, 7, 54, 26);
      this.block(brass, x, 27, 11, 3, 1, 3);
    }
    for (const [z, d] of [[31, 54], [36, 48], [41, 36], [46, 18]] as const) {
      this.block(oak, 0, 0, z, width, d, 5);
      for (const x of [-width * 0.32, width * 0.32]) { this.block(iron, x, 0, z, 7, d + 2, 6); }
    }
    this.block(brass, 0, 28, 21, 14, 4, 15);
    this.block(iron, 0, 30, 25, 4, 1, 6);
  }
  private crate(width: number): void {
    this.posts(width, 64, 55, 7);
    this.block(dark, 0, 0, 2, width - 6, 58, 48);
    for (const z of [3, 19, 35]) { this.block(oak, 0, 0, z, width - 4, 61, 15); }
    for (const y of [-24, -8, 8, 24]) { this.block(oak, 0, y, 50, width - 5, 15, 3); }
    for (const y of [-30, 30]) {
      for (const z of [1, 47]) { this.block(edge, 0, y, z, width, 6, 8); }
    }
    this.angle += Math.atan2(54, width - 13);
    this.block(edge, 0, 0, 53, Math.hypot(width - 13, 54), 7, 3);
    this.angle -= Math.atan2(54, width - 13);
    for (const y of [-32, 32]) { this.rod(edge, 3.5, [6 - width / 2, y, 9], [width / 2 - 6, y, 47]); }
  }
  private barrel(): void {
    this.turn(oak, 0, 0, 0, 24, 26, 30, 55, 24, 55, 21, 51, 21, 51, 0);
    for (const [z, r] of [[3, 26], [16, 29], [35, 29], [47, 26]] as const) {
      this.turn(iron, 0, 0, z, r - 3, z, r + 1, z + 4, r + 1, z + 4, r - 3);
    }
    for (const y of [-8, 8]) { this.block(dark, 0, y, 51, 39, 1.8, 0.5); }
    this.turn(edge, 10, 0, 51, 4, 53, 4, 53, 0);
  }
}
