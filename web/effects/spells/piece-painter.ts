import type { Point, View } from '../effect-types';
import { GlCard, type Shaders } from '../gl-card';
import { Quads } from '../quads';
import { fireBody, fireFloor, fireSpark } from './fire-body';
import { fireClings, fireJet } from './jet-body';
import { bit, forceDart, forceSplash, forceTrail } from './force-body';
import type { Air, Four, Piece, Pieces } from './piece';

// Where the picture lies on the card: its left and top, in squares; the points of a square; and the card's own to one.
interface On { left: number; top: number; scale: number; across: number; down: number }

// Draws the pieces of spells (DR-717), those of one program that follow each other in one go.
export class PiecePainter {
  static readonly sources = { fireBody, fireFloor, fireSpark, forceDart, forceTrail, forceSplash,
    bit, fireJet, fireClings } as const;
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
      const far = deep(one.row ?? one.at[1]);
      if (one.line) { this.ribbon(one, view, far); } else { this.told(one, view, far); }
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
  // A ribbon along its line: a strip whose corners are shared, so that it bends and never breaks.
  private ribbon(piece: Piece, { x: left, y: top, scale, wide, tall }: View, far: number): void {
    const { canvas } = this.card, { none } = PiecePainter, { line = [], form, turned, self, stood = [0, 1, 0] } = piece;
    const across = canvas.width / wide, down = canvas.height / tall, on = { left, top, scale, across, down };
    const sides = PiecePainter.sides(piece, line.map(PiecePainter.put.bind(undefined, on)), on);
    for (let i = 1; i < sides.length; i++) {
      for (const [a, b] of GlCard.six) {
        const [x, y] = sides[i - 1 + b]![a as 0 | 1], along = (i - 1 + b) / (sides.length - 1);
        this.quads.corner(x, y, [a * 2 - 1, along, ...form, ...turned ?? none, ...self ?? none, ...stood, far]);
      }
    }
  }
  private static put({ left, top, scale, across, down }: On, { at: [x, y], up }: Air): Point {
    return [(left + x * scale) * across, (top + (y - up) * scale) * down];
  }
  // The two edges of a ribbon at each of its places: to either side of the way from the one before to the one after;
  // and never wider than it is bent there, or it would be folded over itself.
  private static sides({ wide = 0.1, wides, turns }: Piece, seen: readonly Point[],
    on: On): (readonly [Point, Point])[] {
    const before = turns?.[0], after = turns?.[1];
    return seen.map(([x, y], i) => {
      const a = seen[i - 1] ?? (before ? this.put(on, before) : seen[0]!);
      const b = seen[i + 1] ?? (after ? this.put(on, after) : seen[i]!), [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const part = i / (seen.length - 1);
      const half = wides ? wides[0] + (wides[1] - wides[0]) * part : wide * (0.3 + 0.7 * part);
      const long = Math.hypot(dx, dy) || 1, bent = Math.abs((x - a[0]) * (b[1] - y) - (y - a[1]) * (b[0] - x))
        / (Math.hypot(x - a[0], y - a[1]) * Math.hypot(b[0] - x, b[1] - y) || 1);
      const thin = Math.min(half * on.scale * on.across, 0.55 * long / Math.max(0.05, bent)) / long;
      return [[x - dy * thin, y + dx * thin], [x + dy * thin, y - dx * thin]];
    });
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
