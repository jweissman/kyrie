import type { Point, Pointed } from 'kyr-cartographer';
import { ArenaByHand } from './arena-by-hand';
import { ArenaCanvas } from './arena-canvas';
import { ArenaFigure } from './arena-figure';
import { ArenaMarks } from './arena-marks';
import type { ArenaPainter, Frame, Ring, Stood, Thing, Tile } from './arena-painter';
import { ArenaPicked } from './arena-picked';
import { ArenaPlainStoreys } from './arena-plain-storeys';
import { ArenaRatFigure } from './arena-rat-figure';
import type { Arena } from './arena-types';

type Within = readonly [left: number, top: number, right: number, bottom: number];

// The floor of an arena drawn on a plain canvas, as it is where there is no other painter: its tiles, and what lies
// and whoever stands there, each hidden by what stands before it. It has no fires, and the light its tiles are painted
// by.
export class ArenaPlain implements ArenaPainter {
  readonly name = 'plain';
  readonly outlines = true;
  readonly canvas = document.createElement('canvas');
  private readonly on = this.canvas.getContext('2d', { alpha: false })!;
  private readonly hand = new ArenaByHand();
  private readonly storeys = new ArenaPlainStoreys(this.on);
  private marks?: ArenaMarks;
  // What stands tall enough to hide somebody, and what each lies within, reckoned once for an arena.
  private tall: { thing: Pointed; within: Within }[] = [];
  private arena?: Arena;
  private fresh = false;
  drop(): void { this.canvas.width = 0; }
  private ready({ arena, view, canvas }: Frame): void {
    ArenaCanvas.sized(this.canvas, canvas);
    this.marks ??= new ArenaMarks(this.on, view);
    if (arena === this.arena) { return; }
    const loose = new Set((arena.loose ?? []).map(l => l.name));
    [this.arena, this.fresh] = [arena, true];
    this.tall = (arena.pointed ?? []).filter(p => !loose.has(p.name) && (p.high ?? (p.what === 'pier' ? 1.7 : 0)) >= 1)
      .map(thing => ({ thing, within: ArenaPicked.within(thing.outline) }));
  }
  paint(frame: Frame): boolean {
    this.ready(frame);
    const { view, points, tiles, over, things, rings, holes, swing, outlined } = frame, { on } = this;
    const marks = this.marks!, unit = view.scale * points;
    const laid = things.filter((t): t is Thing => !('draw' in t));
    marks.cleared(...frame.canvas);
    if (this.fresh) { this.first(frame.who); }
    if (frame.storeys) { this.storeys.under(frame); }
    for (const t of tiles) { this.lay(frame, t); }
    if (frame.dusk) { this.darkened(frame, frame.dusk); }
    if (frame.storeys) { this.storeys.own(frame, false); }
    for (const hole of holes) { ArenaRatFigure.hole(on, this.put(frame, hole), unit); }
    for (const t of laid) { this.thing(frame, t, t.shade); }
    for (const r of rings) { if (!r.through) { marks.ring(r.at, points, r); } }
    if (swing) { marks.swept(swing.at, points, { facing: swing.facing, swing: swing.part }); }
    this.hand.drawn(frame.who);
    for (const one of things) {
      if (!('draw' in one)) { this.lies(frame, one); continue; }
      this.figure(one, points, rings.find(r => r.through && r.at === one.at));
    }
    if (frame.storeys) { this.storeys.own(frame, true); }
    for (const t of over) { this.lay(frame, t); }
    if (frame.storeys) { this.storeys.over(frame); }
    for (const t of frame.aloft ?? []) { this.thing(frame, t, t.cut); }
    if (outlined) { marks.outlined(outlined, points); }
    return false;
  }
  // Somebody is drawn once as a crowd is, on the canvas itself and beneath the floor, as an arena is come into: a card
  // stands a tenth of a second over the first of such shapes, and else would as somebody walks.
  private first([one]: Frame['who']): void {
    this.fresh = false;
    one?.draw(this.on, one.put, one.unit);
  }
  // What little light is left is about whoever plays. It is laid on the floor alone, and nobody is darker for it.
  private darkened(frame: Frame, dusk: number): void {
    const { on } = this, [one] = frame.who, [wide, tall] = frame.canvas, [x, y] = one?.put ?? [wide / 2, tall / 2];
    const light = on.createRadialGradient(x, y, 0, x, y, 9 * frame.view.scale * frame.points);
    light.addColorStop(0, `rgba(9, 11, 24, ${0.28 * dusk})`);
    light.addColorStop(1, `rgba(9, 11, 24, ${0.72 * dusk})`);
    on.fillStyle = light;
    on.fillRect(0, 0, wide, tall);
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
    if (!cut[2]) { return; }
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
  // What stands tall between something and the eye. Asked for every thing in view of every pillar there is, and so
  // makes nothing for those that do not hide it.
  private before([x, y]: Point, [l, t, r, b]: Within): Pointed[] {
    const left = x - l, top = y - t, right = x + r, under = y + b, out: Pointed[] = [];
    for (const { thing, within } of this.tall) {
      if (within[0] < right && within[2] > left && within[1] < under && within[3] > top
        && thing.at[1] + thing.at[3] / 2 > y) { out.push(thing); }
    }
    return out;
  }
  // Somebody, and their ring if they have one, hidden by whatever tall thing stands between them and the eye, through
  // which the ring is seen faintly.
  private figure(one: Stood, points: number, ring?: Ring): void {
    const { at, put, unit, tall, wide } = one, { on } = this, marks = this.marks!;
    const before = this.before(at, [wide + 0.3, tall, wide + 0.4, 0.5]);
    on.save();
    for (const p of before) { marks.off(p, points); }
    if (ring) { ArenaFigure.shadow(on, put, unit); }
    if (ring) { marks.ring(at, points, ring); }
    this.hand.onto(on, one);
    on.restore();
    for (const p of ring ? before : []) {
      on.save();
      marks.only(p, points);
      marks.ring(at, points, { ...ring!, faint: ring!.through, part: undefined });
      on.restore();
    }
  }
}
