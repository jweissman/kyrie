import type { Point, View } from '../effect-types';
import { GlCard, type Shaders } from '../gl-card';
import { Quads } from '../quads';
import { fireBody, fireFloor, fireSpark } from './fire-body';
import { fireClings, fireJet } from './jet-body';
import { bit, forceDart, forceSplash, forceTrail } from './force-body';
import { webSilk, webShade } from './web-body';
import { bladeBody, bladeSweep } from './blade-body';
import { orbBody } from './orb-body';
import { globeBody, globeFleck, globePane } from './globe-body';
import { wardBody, wardFacet, wardFleck, wardThrown } from './ward-body';
import type { Air, Four, Piece, Pieces } from './piece';

// Where the picture lies on the card: its left and top, in squares; the points of a square; and the card's own to one.
interface On { left: number; top: number; scale: number; across: number; down: number }

// Draws the pieces of spells (DR-717), those of one program that follow each other in one go.
export class PiecePainter {
  static readonly sources = { fireBody, fireFloor, fireSpark, forceDart, forceTrail, forceSplash,
    bit, fireJet, fireClings, webSilk, webShade, wardBody, wardFleck, wardThrown,
    wardFacet, bladeBody, bladeSweep, orbBody, globeBody, globePane, globeFleck } as const;
  // What the card must make before any of them is drawn (HallMaking).
  static readonly wants: readonly Shaders[] = Object.values(PiecePainter.sources).map(source => ({ source }));
  private static readonly none: Four = [0, 0, 0, 1];
  private static readonly stood = [0, 1, 0] as const;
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
      this.card.use(PiecePainter.sources[one.of], this.values(one.of, view, thins));
      this.quads.sent();
    }
  }
  // Those whose lines are as fine as the canvas has points.
  private static readonly finely: ReadonlySet<Piece['of']> = new Set(['wardBody', 'bladeBody', 'orbBody', 'globeBody', 'globePane']);
  // What a program is told besides the pieces themselves.
  private values(of: Piece['of'], view: View, thins?: Pieces['thins']): Record<string, Four> {
    if (PiecePainter.finely.has(of)) {
      return { fine: [0.75 * view.wide / view.scale / this.card.canvas.width, 0, 0, 0] };
    }
    return of === 'fireBody' ? { thins: this.thin(view, thins) } : {};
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
    const { card: { canvas }, numbers } = this, { line = [] } = piece;
    const across = canvas.width / wide, down = canvas.height / tall, on = { left, top, scale, across, down };
    const sides = PiecePainter.sides(piece, line.map(PiecePainter.spot.bind(undefined, on)), on);
    this.fills(piece, far);
    for (let i = 1; i < sides.length; i++) {
      for (const [a, b] of GlCard.six) {
        const [x, y] = sides[i - 1 + b]![a as 0 | 1], along = (i - 1 + b) / (sides.length - 1);
        numbers[0] = a * 2 - 1; numbers[1] = along;
        this.quads.corner(x, y, numbers);
      }
    }
  }
  private static spot({ left, top, scale, across, down }: On, { at: [x, y], up }: Air): Point {
    return [(left + x * scale) * across, (top + (y - up) * scale) * down];
  }
  // The two edges of a ribbon at each of its places: to either side of the way from the one before to the one after;
  // and never wider than it is bent there, or it would be folded over itself.
  private static sides({ wide = 0.1, wides, turns }: Piece, seen: readonly Point[],
    on: On): (readonly [Point, Point])[] {
    const before = turns?.[0], after = turns?.[1];
    return seen.map(([x, y], i) => {
      const a = seen[i - 1] ?? (before ? this.spot(on, before) : seen[0]!);
      const b = seen[i + 1] ?? (after ? this.spot(on, after) : seen[i]!), [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const part = i / (seen.length - 1);
      const half = wides ? wides[0] + (wides[1] - wides[0]) * part : wide * (0.3 + 0.7 * part);
      const long = Math.hypot(dx, dy) || 1, bent = Math.abs((x - a[0]) * (b[1] - y) - (y - a[1]) * (b[0] - x))
        / (Math.hypot(x - a[0], y - a[1]) * Math.hypot(b[0] - x, b[1] - y) || 1);
      const thin = Math.min(half * on.scale * on.across, 0.55 * long / Math.max(0.05, bent)) / long;
      return [[x - dy * thin, y + dx * thin], [x + dy * thin, y - dx * thin]];
    });
  }
  private static readonly away: Four = [-1e5, -1e5, 1, 0];
  // The eighteen numbers of a corner after its place, written again for each: there are hundreds of pieces to a frame.
  private readonly numbers = Array<number>(18).fill(0);
  private told(one: Piece, { x: left, y: top, scale, wide, tall }: View, far: number): void {
    const { canvas: { width, height } } = this.card, { at, up = 0, box: [l, d, r, u], way } = one, { numbers } = this;
    const c = way ? way[0] : 1, s = way ? way[1] : 0, x = left + at[0] * scale, y = top + (at[1] - up) * scale;
    // Where its middle is, and how far it goes about that at the most, whichever way it is turned.
    const mx = (l + r) / 2, my = (d + u) / 2, half = Math.hypot(r - l, u - d) / 2 * scale;
    const px = x + (mx * c - my * s) * scale, py = y - (mx * s + my * c) * scale;
    if (px + half < 0 || py + half < 0 || px - half > wide || py - half > tall) { return; }
    this.fills(one, far);
    for (const corner of GlCard.six) {
      const a = corner[0], b = corner[1], ax = a ? r : l, ay = b ? u : d;
      // What flies is told in parts of its own box, and everything else in squares.
      numbers[0] = way ? a * 2 - 1 : ax; numbers[1] = way ? b * 2 - 1 : ay;
      this.quads.corner((x + (ax * c - ay * s) * scale) / wide * width, (y - (ax * s + ay * c) * scale) / tall * height,
        numbers);
    }
  }
  // Those that are alike at every corner of a piece.
  private fills({ form, turned, self, stood }: Piece, far: number): void {
    const { numbers } = this, { none } = PiecePainter;
    PiecePainter.put(numbers, 2, form, 4);
    PiecePainter.put(numbers, 6, turned ?? none, 4);
    PiecePainter.put(numbers, 10, self ?? none, 4);
    PiecePainter.put(numbers, 14, stood ?? PiecePainter.stood, 3);
    numbers[17] = far;
  }
  private static put(into: number[], from: number, these: readonly number[], many: number): void {
    for (let i = 0; i < many; i++) { into[from + i] = these[i]!; }
  }
}
