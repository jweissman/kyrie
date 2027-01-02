import type { View } from '../effect-types';
import type { GlCard, Shaders } from '../gl-card';
import { Mingled } from '../mingled';
import { Quads } from '../quads';
import { fireBody, fireFloor, fireSpark } from './fire-body';
import { flame } from './flame-body';
import { fireJet } from './jet-body';
import { bolt, boltBurst, boltHeavy, boltLeft, boltTail } from './bolt-body';
import { bit, steelCut } from './force-body';
import { mist, pool, ray } from './many-body';
import { nova } from './nova-body';
import { roll } from './roll-body';
import { webSilk, webShade } from './web-body';
import { globeBody, globeFleck, globePane } from './globe-body';
import { wardBody, wardFacet, wardFleck, wardThrown } from './ward-body';
import type { Air, Four, Piece, Pieces } from './piece';

// Where the picture lies on the card: its left and top, in squares; the points of a square; and the card's own to one.
interface On { left: number; top: number; scale: number; across: number; down: number }

// Draws the pieces of spells (DR-717), those of one program that follow each other in one go.
export class PiecePainter {
  static readonly sources = { flame, roll, nova, fireBody, fireFloor, fireSpark, bolt, boltTail,
    boltBurst, boltHeavy, boltLeft,
    bit, fireJet, webSilk, webShade, wardBody, wardFleck, wardThrown,
    wardFacet, globeBody, globePane, globeFleck, ray, mist, pool, steelCut } as const;
  // What the card must make before any of them is drawn (HallMaking).
  static readonly wants: readonly Shaders[] = Object.values(PiecePainter.sources).map(source => ({ source,
    boxed: true }));
  // Those of them that whoever begins a run has in their hand, a mage or a warrior.
  static readonly soon: readonly Shaders[] = (['bolt', 'boltTail', 'boltBurst', 'boltLeft', 'bit', 'steelCut'] as const)
    .map(of => PiecePainter.wants.find(w => w.source === PiecePainter.sources[of])!);
  // Those that a card may take longer over than a frame, by how long it took: where there is a fight they are made in
  // the dark before it, since none can be made in parts and the page stands still for each.
  static readonly large: readonly Shaders[] = (['fireBody', 'wardBody', 'pool', 'nova', 'roll', 'fireJet', 'globeBody',
    'webSilk', 'ray', 'globePane', 'fireFloor'] as const)
    .map(of => PiecePainter.wants.find(w => w.source === PiecePainter.sources[of])!);
  private static readonly none: Four = [0, 0, 0, 1];
  private static readonly stood = [0, 1, 0] as const;
  private readonly quads: Quads;
  constructor(private readonly card: GlCard) { this.quads = new Quads(card); }
  // In the order that they are told in. deep: how far from the eye a row of the floor is, or whatever lies on it.
  draw(all: readonly Piece[], view: View, deep: (row: number) => number): void {
    for (const go of Mingled.pieces(all, view)) { this.goes(go.all as Piece[], view, deep); }
  }
  // What flies over everybody: all of a kind together, and the kinds one over another in an order of their own, which
  // never changes. It is as it comes that it is told, and none of it is behind any other.
  over(all: readonly Piece[], view: View, deep: (row: number) => number): void {
    const by: Partial<Record<Piece['of'], Piece[]>> = {};
    for (const one of all) { (by[one.of] ??= []).push(one); }
    for (const of of PiecePainter.kinds) { if (by[of]) { this.goes(by[of], view, deep); } }
  }
  static readonly kinds: readonly Piece['of'][] = ['webShade', 'pool', 'fireFloor', 'boltLeft', 'boltHeavy', 'webSilk', 'nova', 'globePane',
    'globeBody', 'globeFleck', 'mist', 'roll', 'flame', 'fireJet', 'ray', 'boltTail', 'fireBody',
    'boltBurst', 'bolt', 'steelCut', 'bit', 'fireSpark', 'wardBody', 'wardFacet', 'wardThrown', 'wardFleck'];
  // All of one kind, in one go.
  goes(all: readonly Piece[], view: View, deep: (row: number) => number, thins?: Pieces['thins']): void {
    const { gl } = this.card, { of } = all[0]!;
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    ({ wide: this.width, tall: this.height } = this.card);
    for (const one of all) {
      const far = deep(one.row ?? one.at[1]);
      if (one.line) { this.ribbon(one, view, far); } else { this.told(one, view, far); }
    }
    if (this.quads.none) { return; }
    this.card.use(PiecePainter.sources[of], this.values(of, view, thins));
    this.quads.sent();
  }
  // How large the canvas is, asked once for all of them.
  private width = 1;
  private height = 1;
  // Those whose lines are as fine as the canvas has points.
  private static readonly finely: ReadonlySet<Piece['of']> = new Set(['wardBody', 'globeBody', 'globePane']);
  // How much daylight there is where they are, as a program is told of it: light is seen on a bright floor only by what
  // is darker about it, and so each of these covers more of the floor there, and has a deeper edge.
  private static readonly days = { none: [0, 0, 0, 0], full: [1, 0, 0, 0] } as const;
  private static readonly daily: ReadonlySet<Piece['of']> = new Set(['globeBody', 'ray', 'pool', 'bit', 'boltBurst']);
  private day: Four = [...PiecePainter.days.none];
  lies(inDaylight: boolean): void { this.day = PiecePainter.days[inDaylight ? 'full' : 'none'] as unknown as Four; }
  // What a program is told besides the pieces themselves.
  private values(of: Piece['of'], view: View, thins?: Pieces['thins']): Record<string, Four> {
    const { day } = this, daily = PiecePainter.daily.has(of) && { day };
    if (PiecePainter.finely.has(of)) {
      return { fine: [0.75 * view.wide / view.scale / this.card.wide, 0, 0, 0], ...daily };
    }
    if (daily) { return daily; }
    return of === 'fireBody' ? { thins: this.thin(view, thins) } : {};
  }
  // Where on the canvas that is, and how far about it, in its points, up the canvas being more.
  private thin({ x, y, scale, wide, tall }: View, thins?: Pieces['thins']): Four {
    const { wide: across, tall: down } = this.card;
    if (!thins) { return PiecePainter.away; }
    const { at, up } = thins, by = across / wide, high = down / tall;
    return [(x + at[0] * scale) * by, down - (y + (at[1] - up) * scale) * high, 1.5 * scale * by, 0];
  }
  // A ribbon along its line: a strip whose corners are shared, so that it bends and never breaks.
  private ribbon(piece: Piece, { x: left, y: top, scale, wide, tall }: View, far: number): void {
    const { numbers, quads, width, height } = this, many = piece.line!.length, { edges } = PiecePainter;
    PiecePainter.sides(piece, { left, top, scale, across: width / wide, down: height / tall });
    this.fills(piece, far);
    for (let n = 0, e = 0; n < many - 1; n++, e += 4) {
      const x = edges[e]!, y = edges[e + 1]!, ax = edges[e + 2]! - x, ay = edges[e + 3]! - y, bx = edges[e + 4]! - x,
        by = edges[e + 5]! - y;
      quads.begins(x, y, -1, n / (many - 1));
      quads.across(ax, ay, 2, 0);
      quads.down(bx, by, 0, 1 / (many - 1));
      quads.bends(edges[e + 6]! - x - ax - bx, edges[e + 7]! - y - ay - by);
      quads.tells(numbers);
    }
  }
  // The places of a ribbon as they are seen, with the one before the first and the one after the last; and its two
  // edges at each. There are some hundreds of places to a frame, and these are written again for each ribbon.
  private static seen = new Float64Array(2 * 66);
  private static edges = new Float64Array(4 * 64);
  private static spot({ left, top, scale, across, down }: On, { at, up }: Air, n: number): void {
    this.seen[n * 2] = (left + at[0] * scale) * across;
    this.seen[n * 2 + 1] = (top + (at[1] - up) * scale) * down;
  }
  // The two edges of a ribbon at each of its places: to either side of the way from the one before to the one after;
  // and never wider than it is bent there, or it would be folded over itself.
  private static sides({ wide = 0.1, wides, turns, line = [] }: Piece, on: On): void {
    const last = line.length - 1;
    if (this.seen.length < 2 * (last + 3)) {
      [this.seen, this.edges] = [new Float64Array(4 * (last + 3)), new Float64Array(8 * (last + 1))];
    }
    const { seen, edges } = this, { min, max, abs, sqrt } = Math, widest = on.scale * on.across;
    for (let i = 0; i <= last; i++) { this.spot(on, line[i]!, i + 1); }
    this.spot(on, turns?.[0] ?? line[0]!, 0);
    this.spot(on, turns?.[1] ?? line[last]!, last + 2);
    for (let i = 0; i <= last; i++) {
      const n = i * 2, ax = seen[n]!, ay = seen[n + 1]!, x = seen[n + 2]!, y = seen[n + 3]!, bx = seen[n + 4]!,
        by = seen[n + 5]!, dx = bx - ax, dy = by - ay, part = i / last;
      const half = wides ? wides[0] + (wides[1] - wides[0]) * part : wide * (0.3 + 0.7 * part);
      const long = sqrt(dx * dx + dy * dy) || 1;
      const one = (x - ax) ** 2 + (y - ay) ** 2, two = (bx - x) ** 2 + (by - y) ** 2;
      const bent = abs((x - ax) * (by - y) - (y - ay) * (bx - x)) / (sqrt(one * two) || 1);
      const thin = min(half * widest, 0.55 * long / max(0.05, bent)) / long, e = i * 4;
      edges[e] = x - dy * thin; edges[e + 1] = y + dx * thin;
      edges[e + 2] = x + dy * thin; edges[e + 3] = y - dx * thin;
    }
  }
  private static readonly away: Four = [-1e5, -1e5, 1, 0];
  // The sixteen numbers that are the same for all of a piece, written again for each: there are hundreds to a frame.
  private readonly numbers = Array<number>(16).fill(0);
  private told(one: Piece, { x: left, y: top, scale, wide, tall }: View, far: number): void {
    const { at, up = 0, box, way } = one, { numbers, quads, width, height } = this;
    const l = box[0], d = box[1], r = box[2], u = box[3];
    const c = way ? way[0] : 1, s = way ? way[1] : 0, x = left + at[0] * scale, y = top + (at[1] - up) * scale;
    // Where its middle is, and how far it goes about that at the most, whichever way it is turned.
    const mx = (l + r) / 2, my = (d + u) / 2, half = Math.sqrt((r - l) ** 2 + (u - d) ** 2) / 2 * scale;
    const px = x + (mx * c - my * s) * scale, py = y - (mx * s + my * c) * scale;
    if (px + half < 0 || py + half < 0 || px - half > wide || py - half > tall) { return; }
    this.fills(one, far);
    const across = scale / wide * width, down = scale / tall * height, ax = (r - l) * across, ay = (r - l) * down,
      bx = (u - d) * across, by = (u - d) * down;
    // What flies is told in parts of its own box, and everything else in squares.
    quads.begins(x / wide * width + (l * c - d * s) * across, y / tall * height - (l * s + d * c) * down, way ? -1 : l,
      way ? -1 : d);
    quads.across(ax * c, -ay * s, way ? 2 : r - l, 0);
    quads.down(-bx * s, -by * c, 0, way ? 2 : u - d);
    quads.tells(numbers);
  }
  // Those that are alike at every corner of a piece.
  private fills({ form, turned, self, stood }: Piece, far: number): void {
    const { numbers } = this, { none } = PiecePainter;
    const two = turned ?? none, three = self ?? none, four = stood ?? PiecePainter.stood;
    numbers[0] = form[0]; numbers[1] = form[1]; numbers[2] = form[2]; numbers[3] = form[3];
    numbers[4] = two[0]; numbers[5] = two[1]; numbers[6] = two[2]; numbers[7] = two[3];
    numbers[8] = three[0]; numbers[9] = three[1]; numbers[10] = three[2]; numbers[11] = three[3];
    numbers[12] = four[0]; numbers[13] = four[1]; numbers[14] = four[2]; numbers[15] = far;
  }
}
