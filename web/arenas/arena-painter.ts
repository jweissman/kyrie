import type { Point } from 'kyr-cartographer';
import type { LayerSight, Stood } from './arena-layer';
import type { Box } from './arena-types';

// A picture that is ready to be drawn, and stays the same one for as long as its key stands.
export type Picture = HTMLCanvasElement | ImageBitmap;
// A tile of the floor, or of what is over it: where it lies, in squares; and how much of it is in yet, from 0 to 1.
export interface Tile { key: string; picture: Picture; at: Box; part: number }
// Something loose: where on its picture it is, and its shadow (cut, shade), and where in either of those the middle of
// its foot is; how many of its points there are to a square; where it stands, and how high off the floor.
export interface Thing { key: string; picture: Picture; cut: Box; shade: Box; foot: readonly [number, number];
  unit: number; at: Point; up: number; wide: number; glow?: { ink: string; reach: number } }
// A ring about a place on the floor, so wide; seen so faintly through whatever hides it, where it is seen so at all.
export interface Ring { at: Point; wide: number; through?: number }
// All there is to draw of an arena in one frame, by plain values. canvas: how many points the canvas has each way.
// tiles: the floor, in the order they are laid; over: what hangs over it, after all the rest. things: whoever stands
// there and whatever lies there, the nearest the eye last. swing: a blow, and how far through it is.
export interface Frame extends Omit<LayerSight, 'clear'> { canvas: readonly [number, number]; tiles: readonly Tile[];
  over: readonly Tile[]; things: readonly (Stood | Thing)[]; rings: readonly Ring[]; holes: readonly Point[];
  swing?: { at: Point; facing: number; part: number } }
// Whoever draws the floor of an arena (ArenaPlain, and the one in web/effects), on a canvas of their own.
export interface ArenaPainter {
  // What it is called, for whoever asks who draws (ArenaFrames).
  readonly name: string;
  readonly canvas: HTMLCanvasElement;
  // Whether it would have its pictures as bitmaps, to hand on to the screen's own painter.
  readonly bitmaps?: boolean;
  // Whether another frame is wanted, nothing else having changed. One that throws is done without from then on.
  paint(frame: Frame): boolean;
  // The picture of a key is let go.
  dropped?(key: string): void;
  drop(): void;
}
