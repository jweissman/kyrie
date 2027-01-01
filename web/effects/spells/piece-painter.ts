import type { View } from '../effect-types';
import { GlCard, type Shaders } from '../gl-card';
import { Quads } from '../quads';
import { fireBody, fireFloor, fireSpark } from './fire-body';
import { fireClings, fireJet } from './jet-body';
import { bit, forceDart, forceSplash, forceTrail } from './force-body';
import type { Four, Piece, Pieces } from './piece';

// Draws the pieces of spells (DR-717), those of one program that follow each other in one go.
export class PiecePainter {
  static readonly sources = { fireBody, fireFloor, fireSpark, forceDart, forceTrail, forceSplash,
    bit, fireJet, fireClings } as const;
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
  private ribbon({ line = [], wide = 0.1, wides, turns: [before, after] = [], form, turned, self, stood = [0, 1, 0] }: Piece, { x: left, y: top, scale, wide: w, tall: h }: View,
    far: number): void {
    const { canvas } = this.card, { none } = PiecePainter, across = canvas.width / w, down = canvas.height / h;
    const put = ({ at: [x, y], up }: NonNullable<Piece['line']>[number]): Point => [(left + x * scale) * across,
      (top + (y - up) * scale) * down], seen = line.map(put);
    const sides = seen.map(([x, y], i) => {
      const [a, b] = [seen[i - 1] ?? (before ? put(before) : seen[0]!), seen[i + 1] ?? (after ? put(after) : seen[i]!)], [dx, dy] = [b[0] - a[0],
        b[1] - a[1]], part = i / (seen.length - 1),
        half = wides ? wides[0] + (wides[1] - wides[0]) * part : wide * (0.3 + 0.7 * part), thin = half * scale * across / (Math.hypot(dx, dy) || 1);
      return [[x - dy * thin, y + dx * thin], [x + dy * thin, y - dx * thin]] as const;
    });
    for (let i = 1; i < sides.length; i++) {
      for (const [a, b] of GlCard.six) {
        const [x, y] = sides[i - 1 + b]![a as 0 | 1];
        this.quads.corner(x, y, [a * 2 - 1, (i - 1 + b) / (sides.length - 1), ...form, ...turned ?? none, ...self ?? none,
          ...stood, far]);
      }
    }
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
    PiecePainter.put(numbers, 2, one.form, 4);
    PiecePainter.put(numbers, 6, one.turned ?? PiecePainter.none, 4);
    PiecePainter.put(numbers, 10, one.self ?? PiecePainter.none, 4);
    PiecePainter.put(numbers, 14, one.stood ?? PiecePainter.stood, 3);
    numbers[17] = far;
    for (const corner of GlCard.six) {
      const a = corner[0], b = corner[1], ax = a ? r : l, ay = b ? u : d;
      // What flies is told in parts of its own box, and everything else in squares.
      numbers[0] = way ? a * 2 - 1 : ax; numbers[1] = way ? b * 2 - 1 : ay;
      this.quads.corner((x + (ax * c - ay * s) * scale) / wide * width, (y - (ax * s + ay * c) * scale) / tall * height,
        numbers);
    }
  }
  private static put(into: number[], from: number, these: readonly number[], many: number): void {
    for (let i = 0; i < many; i++) { into[from + i] = these[i]!; }
  }
}
