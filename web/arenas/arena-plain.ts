import type { Point, Pointed } from 'kyr-cartographer';
import { ArenaFigure } from './arena-figure';
import { ArenaLayers, type ArenaLayer, type LayerSight, type Stood } from './arena-layer';
import { ArenaMarks } from './arena-marks';
import type { ArenaPainter, Frame, Thing, Tile } from './arena-painter';
import { ArenaPicked } from './arena-picked';
import { ArenaRatFigure } from './arena-rat-figure';
import type { Arena } from './arena-types';

type Within = readonly [left: number, top: number, right: number, bottom: number];

// The floor of an arena drawn on a plain canvas, as it is where there is no other painter: its tiles; what lies and
// whoever stands there, each hidden by what stands before it; and the layers laid under, among and over them.
export class ArenaPlain implements ArenaPainter {
  readonly name = 'plain';
  readonly canvas = document.createElement('canvas');
  private readonly on = this.canvas.getContext('2d', { alpha: false })!;
  private readonly layers: ArenaLayers;
  private marks?: ArenaMarks;
  // What stands tall enough to hide somebody, and what each lies within, reckoned once for an arena.
  private tall: { thing: Pointed; within: Within }[] = [];
  private arena?: Arena;
  constructor(layers: readonly ArenaLayer[] = []) { this.layers = new ArenaLayers(layers); }
  static of(layers?: readonly ArenaLayer[]): ArenaPlain { return new ArenaPlain(layers); }
  drop(): void { this.canvas.width = 0; }
  private ready({ arena, view, canvas: [wide, tall] }: Frame): void {
    const { canvas } = this;
    if (canvas.width !== wide || canvas.height !== tall) { [canvas.width, canvas.height] = [wide, tall]; }
    this.marks ??= new ArenaMarks(this.on, view);
    if (arena === this.arena) { return; }
    const loose = new Set((arena.loose ?? []).map(l => l.name));
    this.arena = arena;
    this.tall = (arena.pointed ?? []).filter(p => !loose.has(p.name) && (p.high ?? (p.what === 'pier' ? 1.7 : 0)) >= 1)
      .map(thing => ({ thing, within: ArenaPicked.within(thing.outline) }));
  }
  paint(frame: Frame): boolean {
    this.ready(frame);
    const { view, points, tiles, over, things, rings, holes, swing } = frame, { layers, on } = this;
    const marks = this.marks!;
    const sight: LayerSight = { ...frame, clear: this.clear.bind(this, points) }, unit = view.scale * points;
    const laid = things.filter((t): t is Thing => !('draw' in t));
    marks.cleared(...frame.canvas);
    for (const t of tiles) { this.lay(frame, t); }
    layers.each(on, l => l.see?.(sight));
    for (const hole of holes) { ArenaRatFigure.hole(on, this.put(frame, hole), unit); }
    for (const t of laid) { this.thing(frame, t, t.shade); }
    layers.each(on, l => l.under?.(on, sight));
    for (const r of rings) { if (!r.through) { marks.ring(r.at, points, r); } }
    if (swing) { marks.swept(swing.at, points, { facing: swing.facing, swing: swing.part }); }
    for (const one of things) {
      if (!('draw' in one)) { this.lies(frame, one); continue; }
      layers.each(on, l => l.behind?.(on, sight, one));
      this.figure(one, sight, rings.find(r => r.through && r.at === one.at)?.through);
    }
    for (const t of over) { this.lay(frame, t); }
    layers.each(on, l => l.over?.(on, sight));
    return layers.moving;
  }
  private put({ view, points }: Frame, at: Point): [number, number] {
    const [x, y] = view.view(at);
    return [view.put(x) * points, view.put(y) * points];
  }
  private lay({ view, points }: Frame, { picture, at: [x, y, wide, tall], part }: Tile): void {
    const { on } = this, [sx, sy] = view.view([x, y]), by = view.scale * points;
    on.globalAlpha = part;
    on.drawImage(picture, sx * points, sy * points, wide * by, tall * by);
    on.globalAlpha = 1;
  }
  // Something loose, or its shadow, which falls further off the higher it is.
  private thing(frame: Frame, t: Thing, cut: Thing['cut']): void {
    const unit = frame.view.scale * frame.points, by = unit / t.unit, [x, y] = this.put(frame, t.at);
    const [left, top, wide, tall] = cut, [dx, dy] = cut === t.shade ? [t.up * 0.35, t.up * 0.25] : [0, -t.up];
    this.on.drawImage(t.picture, left, top, wide, tall, x + dx * unit - t.foot[0] * by, y + dy * unit - t.foot[1] * by,
      wide * by, tall * by);
  }
  private lies(frame: Frame, t: Thing): void {
    const by = t.wide + 0.1, before = this.before(t.at, [by, 1.2, by, by]);
    if (!before.length) { this.thing(frame, t, t.cut); return; }
    this.on.save();
    for (const p of before) { this.marks!.off(p, frame.points); }
    this.thing(frame, t, t.cut);
    this.on.restore();
  }
  private clear(points: number, on: CanvasRenderingContext2D, [x, y]: Point, reach: number): void {
    const box = [x - reach, y - reach, x + reach, y + reach] as const;
    for (const { thing, within } of this.tall) {
      if (ArenaPlain.meets(within, box)) { this.marks!.off(thing, points); }
    }
  }
  // What stands tall between something and the eye.
  private before([x, y]: Point, [l, t, r, b]: Within): Pointed[] {
    const box = [x - l, y - t, x + r, y + b] as const;
    return this.tall.filter(({ thing: { at }, within }) => at[1] + at[3] / 2 > y && ArenaPlain.meets(within, box))
      .map(({ thing }) => thing);
  }
  // Somebody, and their ring if they have one, hidden by whatever tall thing stands between them and the eye, through
  // which the ring is seen faintly.
  private figure(one: Stood, sight: LayerSight, ring?: number): void {
    const { at, put, unit, draw, tall, wide } = one, { points } = sight, { on, layers } = this, marks = this.marks!;
    const before = this.before(at, [wide + 0.3, tall, wide + 0.4, 0.5]);
    on.save();
    for (const p of before) { marks.off(p, points); }
    if (ring && !layers.shades) { ArenaFigure.shadow(on, put, unit); }
    if (ring) { marks.ring(at, points); }
    if (!layers.each(on, l => l.figure?.(on, sight, one))) { draw(on, put, unit); }
    on.restore();
    for (const p of ring ? before : []) {
      on.save();
      marks.only(p, points);
      marks.ring(at, points, { faint: ring });
      on.restore();
    }
  }
  private static meets([left, top, right, bottom]: Within, [l, t, r, b]: Within): boolean {
    return left < r && right > l && top < b && bottom > t;
  }
}
