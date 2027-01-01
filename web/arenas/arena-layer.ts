import type { Point } from 'kyr-cartographer';
import type { ArenaLens } from './arena-lens';
import type { Arena } from './arena-types';

// Somebody on the floor as a layer is told of them: where, in squares; where that is on the canvas, already on a whole
// point of it at rest; how many of its points there are to a square; and their own drawing, for any canvas. tall, wide:
// how high they stand, and how far to either side, in squares.
export interface Stood { id: string; at: Point; put: [number, number]; unit: number; tall: number; wide: number;
  draw(this: void, on: CanvasRenderingContext2D, put: readonly [number, number], unit: number): void }
// What a layer is told on every frame. points: the canvas's to one of the page's. seconds: since the page began, or the
// same always for one who asks for less motion (still). who: all that stand there, the nearest the eye last.
export interface LayerSight { view: ArenaLens; points: number; seconds: number; still: boolean; size: [number, number];
  arena: Arena; who: readonly Stood[];
  // Keeps what is drawn next off whatever stands tall within so many squares of a place, until the canvas is restored.
  clear(on: CanvasRenderingContext2D, at: Point, reach: number): void }
// One of the things laid over an arena's picture: its fires and their light, shadows, water, mist (DR-692). Any part of
// it may be left out. They are called in this order, and the next layer after this one.
export interface ArenaLayer {
  // Whether it wants another frame, read once it has seen this one.
  readonly moving: boolean;
  // Whether it casts the shadows of those who stand there, who then have none of their own.
  readonly shades?: boolean;
  see?(sight: LayerSight): void;
  // On the floor, before anybody; before one of them; the one themselves, true where it has drawn them; and over all.
  under?(on: CanvasRenderingContext2D, sight: LayerSight): void;
  behind?(on: CanvasRenderingContext2D, sight: LayerSight, one: Stood): void;
  figure?(on: CanvasRenderingContext2D, sight: LayerSight, one: Stood): boolean;
  over?(on: CanvasRenderingContext2D, sight: LayerSight): void;
}
// The layers there are, each left out for good if it once throws: the floor and whoever walks there are drawn without.
export class ArenaLayers {
  // What the time is held at for one who asks for less motion.
  static readonly still = 7.3;
  constructor(private all: readonly ArenaLayer[] = []) {}
  get moving(): boolean { return this.all.some(l => l.moving); }
  get shades(): boolean { return this.all.some(l => l.shades); }
  // Each told in turn, the canvas given back as it was lent.
  each(on: CanvasRenderingContext2D, tell: (layer: ArenaLayer) => unknown): boolean {
    let did = false;
    for (const layer of this.all) {
      on.save();
      try { did = tell(layer) === true || did; }
      catch (e) { console.error('A layer of the arena is left out', e); this.all = this.all.filter(l => l !== layer); }
      on.restore();
    }
    return did;
  }
}
