import type { SubstanceName } from '../../../src/looks/parts';
import type { Box, Point } from '../effect-types';
import { shapeLooks } from './values';

// One shape of one substance at a place, as the card is told it. at: where it begins, in squares of the floor; up: how
// far above it. kind: its number for the card (values.ts). of: its substance, or danger's red; figure: how it is drawn,
// where not as its substance is. long: how long it is, or how far out. wide: half the width of its stroke. high: how
// high it goes. way: which way it goes, in radians, up the screen being more. come, worn and strong: how much of it
// there is, how much is eaten away, and how strongly it is seen. heart: how much brighter it is. reach: how far it
// lights the floor, and bright, how strongly.
export interface Drawn { key: string; kind: number; of: SubstanceName | 'danger'; figure?: string; at: Point; up?: number;
  long: number; wide: number; high?: number; way?: number; come: number; worn?: number; strong: number; heart?: number;
  lies?: boolean; fades?: boolean; face?: Face; off?: number }
// Of a wall: the face of a block of it that is toward whoever looks, its top or its nearer end; or one upright piece of
// a sheet that goes away from them, which begins so far along it (off).
export type Face = 'front' | 'top' | 'end' | 'post';

// Where a shape is on the floor and on the screen.
export class DrawnPlaces {
  // How deep a wall that is a block is.
  static readonly block = 0.5;
  // The box that holds it, about where it begins, its own way being across.
  static within(one: Drawn): Box {
    return one.face ? DrawnPlaces.faced(one, one.face) : DrawnPlaces.whole(one);
  }
  // high: of a block, its own height and its depth together, since its top is seen past its face.
  private static faced({ long, high = 0, off = 0, wide }: Drawn, face: Face): Box {
    const { block } = DrawnPlaces, up = high - block;
    if (face === 'post') { return [off, -0.15, off + wide * 2, high * 1.05]; }
    return face === 'front' ? [0, 0, long - block, up] : face === 'top' ? [0, up, long - block, high]
      : [long - block, 0, long, up];
  }
  private static whole({ kind, long, wide, high = 0, of, come: part }: Drawn): Box {
    const come = of === 'danger' ? 1 : part;
    const m = 0.08, far = long + wide + m, { bolt, line, cone, spread, wall, touch } = shapeLooks;
    if (kind === bolt.kind) { return [-far, -wide * 1.5 - m, wide * 1.5 + m, wide * 1.5 + m]; }
    if (kind <= line.kind) { return [-wide - m, -wide * 1.5 - m, long * come + wide + m, wide * 1.5 + m]; }
    if (kind === cone.kind) { const on = long * come + m; return [-m, -on * 0.72 - m, on, on * 0.72 + m]; }
    if (kind <= spread.kind) { const on = long * come * 1.1 + m; return [-on, -on, on, on * 1.42]; }
    if (kind === wall.kind) { return [-0.2, -0.15, long * come + 0.2, high * 1.1]; }
    if (kind === touch.kind) { const on = long * 1.9 + wide + m; return [-on, -on * 1.75, on, on * 1.75]; }
    if (kind === 13) { return [-long, -0.3, long, high]; }
    const on = long * (kind === 12 ? 1.35 : 1) + wide + m;
    return [-on, -on, on, on + (kind === 11 ? high + 0.3 : 0)];
  }
  // Where a place of it is: across and down the screen, in squares; and how near the eye, by the row of the floor.
  static put(one: Drawn, a: number, b: number): [number, number, number] {
    const { kind, at: [x, y], up = 0, way = 0, lies } = one, { cone, wall } = shapeLooks;
    const [c, s] = [Math.cos(way), Math.sin(way)];
    if (one.face) { return DrawnPlaces.stands(one, [a, b], [c, s]); }
    if (kind === wall.kind) { return [x + a * c, y - a * s - up - b, y - a * s]; }
    const [right, over] = kind <= cone.kind ? [a * c - b * s, a * s + b * c] : [a, b];
    return [x + right, y - over - up, lies || kind <= cone.kind ? y - over : y];
  }
  // The same of a wall's faces. Its depth goes away from whoever looks, which is up the screen.
  private static stands({ at: [x, y], face, long, high = 0, off = 0, wide }: Drawn, [a, b]: Point,
    [c, s]: Point): [number, number, number] {
    const { block } = DrawnPlaces, to = c < 0 ? 1 : -1;
    if (face === 'post') { const on = off + wide; return [x + on * c + a - on, y - on * s - b, y - on * s]; }
    const along = face === 'end' ? long - block : a, up = face === 'top' ? high - block : b;
    const back = face === 'end' ? a - along : face === 'top' ? b - up : 0;
    const row = y - along * s + back * to * c;
    return [x + along * c + back * to * s, row - up, row + (face === 'front' ? 0 : 0.01)];
  }
}
