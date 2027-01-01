import { Bare } from './bare';
import { FigureLight } from './figure-light';
import { FigureSheet } from './figure-sheet';
import { Joints } from './joints';
import { Lofts } from './lofts';
import { Moves, type Move } from './moves';
import { Solids } from './solids';

// One picture of somebody, asked for by plain values, so that it can be drawn by a worker: which way they face, what
// they do and how far through it they are; how large, where their foot is on it, and how finely it is reckoned.
export interface Wanted { facing: number; move: Move; part: number; unit: number; size: readonly [number, number];
  foot: readonly [number, number]; fine: number; shade: { unit: number; size: readonly [number, number];
    foot: readonly [number, number] } }
// Its points, and those of their shadow on the floor, which is a picture of its own, softer and wider.
export interface Done { figure: Uint8ClampedArray<ArrayBuffer>; shade: Uint8ClampedArray<ArrayBuffer>; took: number }

// Somebody drawn: joints first, what is on them, and the light.
export class Drawn {
  static of({ facing, move, part, unit, size, foot, fine, shade }: Wanted): Done {
    const began = performance.now(), solids = new Solids();
    new Bare(new Lofts(solids, unit < 60 ? 0.35 : unit < 120 ? 0.45 : 1), new Joints(facing, Moves.of(move, part)));
    return { figure: new FigureSheet(solids, { size, foot, unit, fine }).picture(),
      shade: FigureLight.shadow(solids, shade.size, shade.foot, shade.unit), took: performance.now() - began };
  }
}
