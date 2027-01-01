import type { Point, View } from '../effect-types';
import { GlCard, type Shaders } from '../gl-card';
import { Quads } from '../quads';
import { fireBody, fireFloor, fireSpark } from './fire-body';
import type { Four, Piece, Pieces } from './piece';

// Draws the pieces of spells (DR-717), those of one program that follow each other in one go.
export class PiecePainter {
  static readonly sources = { fireBody, fireFloor, fireSpark } as const;
  // What the card must make before any of them is drawn (HallMaking).
  static readonly wants: readonly Shaders[] = Object.values(PiecePainter.sources).map(source => ({ source }));
  private static readonly none: Four = [0, 0, 0, 1];
  private readonly quads: Quads;
  constructor(private readonly card: GlCard) { this.quads = new Quads(card); }
  // deep: how far from the eye a row of the floor is, or whatever lies on it.
  draw(all: readonly Piece[], view: View, deep: (row: number) => number, thins?: Pieces['thins']): void {
    if (!all.length) { return; }
    const { gl } = this.card;
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const [i, one] of all.entries()) {
      this.told(one, view, deep(one.row ?? one.at[1]));
      if (one.of === all[i + 1]?.of || this.quads.none) { continue; }
      this.card.use(PiecePainter.sources[one.of], one.of === 'fireBody' ? { thins: this.thin(view, thins) } : {});
      this.quads.sent();
    }
  }
  // Where on the canvas that is, and how far about it, in its points, up the canvas being more.
  private thin({ x, y, scale, wide, tall }: View, thins?: Pieces['thins']): Four {
    const { canvas } = this.card;
    if (!thins) { return PiecePainter.away; }
    const { at, up } = thins, by = canvas.width / wide, high = canvas.height / tall;
    return [(x + at[0] * scale) * by, canvas.height - (y + (at[1] - up) * scale) * high, 1.5 * scale * by, 0];
  }
  private static readonly away: Four = [-1e5, -1e5, 1, 0];
  private told({ at: [x, y], up = 0, box: [l, d, r, u], way, form, turned = PiecePainter.none, self = PiecePainter.none,
    stood = [0, 1, 0] }: Piece, { x: left, y: top, scale, wide, tall }: View, far: number): void {
    const { canvas } = this.card, [c, s]: Point = way ?? [1, 0], on: number[][] = [];
    for (const [a, b] of GlCard.six) {
      const [px, py] = [a ? r : l, b ? u : d], sx = px * c - py * s, sy = px * s + py * c;
      on.push([(left + (x + sx) * scale) / wide * canvas.width, (top + (y - up - sy) * scale) / tall * canvas.height]);
    }
    if (on.every(p => p[0]! < 0) || on.every(p => p[1]! < 0) || on.every(p => p[0]! > canvas.width)
      || on.every(p => p[1]! > canvas.height)) { return; }
    for (const [i, [a, b]] of GlCard.six.entries()) {
      // What flies is told in parts of its own box, and everything else in squares.
      const [px, py] = way ? [a * 2 - 1, b * 2 - 1] : [a ? r : l, b ? u : d];
      this.quads.corner(on[i]![0]!, on[i]![1]!, [px, py, ...form, ...turned, ...self, ...stood, far]);
    }
  }
}
