import type { GroundHeights } from 'kyr-cartographer';
import type { Stood, Thing } from '../arenas/arena-painter';
import { ArenaShelves, type Laid } from '../arenas/arena-shelves';
import type { Eyed } from '../arenas/own-eyes';
import type { Box, View } from './effect-types';
import type { GlCard, Target } from './gl-card';
import { KeptPoses, type Drawing, type Slot } from './kept-poses';
import { LitFigure } from './lit-figure';
import { SmoothTarget } from './smooth-target';

// Where somebody's picture is on the sheet, to a part of it; where it goes on the canvas, in points; where in it the
// middle of their feet is, in points; and how much of the sheet a square of the floor is, each way. glows: it is a
// light, and nobody: it has no shadow and is not seen in water.
export interface Placed {
  one: Stand; glows?: true; from: Box; to: Box; feet: readonly [number, number]; square: readonly [number, number];
}
type Stand = Pick<Stood, 'id' | 'at' | 'row' | 'short' | 'stair' | 'tall' | 'unit' | 'put' | 'body' | 'pale' | 'seen' | 'burnt'>;
// Somebody to be drawn by the card, and where on the sheet their feet are, in points.
export interface Cast { one: Stood; feet: readonly [number, number] }
// Whoever can draw bodies in the round on a sheet so large, its first row the uppermost (web/arenas/figure). It takes
// the card up with its own programs and corners, and leaves it with none.
// from: the first square of the place that the eyes are told by; up: how high they all stand, or the
// ground where it rises and falls; light: how
// bright it is where one of them does.
export interface Standing { from: readonly [number, number]; up: number; canvas: readonly [number, number];
  ground?: GroundHeights; seconds: number; eyed: Eyed; light(this: void, one: Stood): number }
export interface Crowd {
  // All that it must make first, while the page goes on: wait is until the page has had its turn; onto has something
  // drawn on a sheet such as they will have, which nobody sees.
  ahead(wait: () => Promise<unknown>, onto: (drawn: () => void) => void): Promise<void>;
  draws(one: Pick<Stood, 'body'>): boolean;
  draw(all: readonly Cast[], sheet: readonly [number, number], seconds: number): void;
  // The same on the floor itself, by the depth that is there, as it is seen from somebody's own eyes.
  stand(all: readonly Stood[], how: Standing): void;
}

// Whoever stands there, all on one small sheet that is made anew for every frame: those who have a body in the round
// by the card itself; those of whom there are a few drawings, and small lights, by what is kept of them there; and the
// rest by their own hand on a canvas, which the card is sent.
export class FigureSheet {
  private readonly on = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  private made?: Target;
  private readonly smooth: SmoothTarget;
  private readonly kept: KeptPoses;
  private keeps = false;
  constructor(private readonly card: GlCard, private readonly crowd?: Crowd) {
    [this.smooth, this.kept] = [new SmoothTarget(card), new KeptPoses(card)];
  }
  stand(all: readonly Stood[], how: Standing): void { this.crowd?.stand(all, how); this.card.back(); }
  get picture(): WebGLTexture { return this.made!.picture; }
  get size(): Pick<Target, 'wide' | 'tall'> { return this.made!; }
  // Whoever draws them makes ready, and so does the sheet.
  async ahead(wait: () => Promise<unknown>): Promise<void> {
    await this.crowd?.ahead(this.between.bind(this, wait),
      drawn => { this.smooth.onto(this.sheet(512, 384), [512, 384], drawn); });
    this.card.back();
  }
  // Somebody else may draw with the card between one step of theirs and the next.
  private async between(wait: () => Promise<unknown>): Promise<void> {
    this.card.back();
    await wait();
  }
  // Whatever lies loose there and has a body that can be drawn here, as somebody who stands.
  raised(t: Stood | Thing, { x, y, scale }: View): Stood | Thing {
    const { body, at, on = at, up = 0, key, wide, pale, seen, burnt } = t as Thing;
    if ('draw' in t || !body) { return t; }
    const stood = { id: key, at, put: [x + on[0] * scale, y + (on[1] - up) * scale] as [number, number], unit: scale,
      tall: body.tall, wide, body, pale, seen, burnt, draw: FigureSheet.none };
    return this.crowd?.draws(stood) ? stood : t;
  }
  private static none(this: void): void { /* The card draws it, or its own picture is drawn. */ }
  // Those alone who are in view, or whose shadow may be, in the order they are told.
  place(all: readonly (Stood | Thing)[], view: View, seconds = 0): Placed[] {
    const who = all.filter(one => !('draw' in one) || this.near(one)), by = new Map<Stood | Thing, Placed>();
    if (!who.length) { return []; }
    const people = who.filter(one => 'draw' in one), round: Stood[] = [], others: Stood[] = [];
    for (const one of people) { (this.crowd?.draws(one) ? round : others).push(one); }
    this.keeps ||= who.length > people.length || others.some(one => one.pose);
    const shelves = ArenaShelves.within(round), least = this.sheet(Math.max(1, shelves.wide), shelves.tall + 1);
    if (this.keeps) { this.keep(who.filter(one => !('draw' in one) || one.pose && others.includes(one)), view, by); }
    const hand = new ArenaShelves(others.filter(one => !by.has(one)));
    const sheet = hand.all.length ? this.sheet(hand.wide, shelves.tall + hand.tall) : least;
    // A larger one is empty, and they are kept anew on it.
    if (sheet.wide !== least.wide || sheet.tall !== least.tall) { return this.place(all, view, seconds); }
    for (const p of [...this.byCard(shelves, sheet, seconds), ...this.byHand(hand, sheet, shelves.tall)]) {
      by.set(p.one as Stood, p);
    }
    return who.flatMap(one => by.get(one) ?? []);
  }
  // Where there is no room for one more, all of them are let go and those who are seen now are drawn again.
  private keep(all: readonly (Stood | Thing)[], view: View, by: Map<Stood | Thing, Placed>): void {
    const { kept } = this, unit = kept.unit(view.scale);
    this.alike = undefined;
    kept.onto(this.made!);
    if (all.every(one => this.lays(one, { view, unit, by }))) { return; }
    kept.clear();
    this.alike = undefined;
    by.clear();
    for (const one of all) { this.lays(one, { view, unit, by }); }
  }
  private lays(one: Stood | Thing, { view, unit, by }: { view: View; unit: number;
    by: Map<Stood | Thing, Placed> }): boolean {
    const placed = 'draw' in one ? this.posed(one, unit) : this.light(one, view);
    if (placed) { by.set(one, placed); }
    return !!placed;
  }
  private posed(one: Stood, unit: number): Placed | undefined {
    const { pose, put: [x, y] } = one, key = `${pose!.key}/${unit}`;
    const slot = this.kept.of(one.id, key, () => FigureSheet.drawing(one, unit));
    return slot && this.laid(one, slot, [Math.round(x), Math.round(y)], one.unit / unit);
  }
  private static drawing(one: Stood, unit: number): Drawing {
    const { wide, tall, feet } = ArenaShelves.room({ ...one, unit });
    return { wide, tall, feet, trim: true, draw: FigureSheet.posing.bind(undefined, one, feet, unit) };
  }
  private static posing(this: void, { pose }: Stood, feet: readonly [number, number], unit: number,
    on: CanvasRenderingContext2D): void { pose!.draw(on, feet, unit); }
  // A small light, by its own picture, kept near the size that it is seen in: a large picture read small is not smooth.
  // A thousand pieces of gold are alike but for where they are.
  private light(t: Thing, { x, y, scale }: View): Placed | undefined {
    const { at, on = at, up } = t, left = x + on[0] * scale, top = y + (on[1] - up) * scale, { alike } = this;
    if (!alike || alike.of.cut !== t.cut || alike.of.unit !== t.unit || alike.of.key !== t.key) {
      const as = this.lit(t, [left, top], scale);
      this.alike = as && { of: t, as, from: [as.to[0] - left, as.to[1] - top, as.to[2] - left, as.to[3] - top] };
      return as;
    }
    const { as: { from, feet, square }, from: [l, u, r, d] } = alike;
    return { one: { id: t.key, at, put: [left, top], unit: scale, tall: t.wide }, glows: true, from, feet, square,
      to: [left + l, top + u, left + r, top + d] };
  }
  // The last that was laid in this frame; and how far its corners are from where it is put.
  private alike?: { of: Thing; as: Placed; from: Box } | undefined;
  private lit(t: Thing, put: [number, number], scale: number): Placed | undefined {
    const { cut: [l, top, w, h], foot: [fx, fy], at, unit, key } = t, by = scale / unit;
    const size = Math.ceil(2 ** (Math.ceil(Math.log2(Math.max(4, w * by)) * 4) / 4)), much = size / w;
    const slot = this.kept.slot(`${key}/${l},${top}/${size}`, () => ({ wide: size, tall: Math.ceil(h * much),
      feet: [fx * much, fy * much], draw: FigureSheet.lighting.bind(undefined, t, much) }));
    return slot && { ...this.laid({ id: key, at, put, unit: scale, tall: t.wide }, slot, put, by / much), glows: true };
  }
  private static lighting(this: void, { picture, cut: [x, y, w, h] }: Thing, by: number,
    on: CanvasRenderingContext2D): void { on.drawImage(picture, x, y, w, h, 0, 0, w * by, h * by); }
  private laid(one: Stand, { x, y, wide, tall, feet: [fx, fy] }: Slot, [left, top]: readonly [number, number],
    by: number): Placed {
    const { wide: w, tall: h } = this.made!, [l, t] = [left - fx * by, top - fy * by];
    return { one, from: [x / w, y / h, (x + wide) / w, (y + tall) / h], to: [l, t, l + wide * by, t + tall * by],
      feet: [fx * by, fy * by], square: [one.unit / by / w, one.unit / by / h] };
  }
  // Past a shadow's end there is a little more of it (HallThings.shadow), and it is as wide as they are.
  private near({ put: [x, y], unit, tall, wide, body }: Stood): boolean {
    const { wide: width, tall: height } = this.card, most = Math.max(LitFigure.reaches(tall), tall * 1.35);
    const far = (1.1 * most + Math.max(wide * 1.2, tall) + (body?.thrown?.up ?? 0)) * unit;
    return x > -far && y > -far && x < width + far && y < height + far;
  }
  // No smaller than it has been, so that it is seldom made.
  private sheet(wide: number, tall: number): Target {
    const { made, keeps } = this, { room } = KeptPoses;
    const [least, high] = keeps ? [room.left + room.wide, room.tall] : [0, 0];
    const [w, h] = [[Math.max(wide, least), made?.wide ?? 0], [Math.max(tall, high), made?.tall ?? 0]]
      .map(([now, was]) => Math.max(was!, Math.ceil(now! / 128) * 128));
    return this.made = this.card.target(made, w!, h!);
  }
  private byCard({ all, wide, tall, part }: ArenaShelves, sheet: Target, seconds: number): Placed[] {
    if (!all.length) { return []; }
    const out = all.map(l => FigureSheet.placed(l, sheet, part));
    const casts = all.map(({ one, at: [x, y] }, i): Cast =>
      ({ one: part === 1 ? one : { ...one, unit: one.unit * part },
        feet: [x + out[i]!.feet[0] * part, y + out[i]!.feet[1] * part] }));
    this.smooth.onto(sheet, [wide, tall], () => { this.crowd!.draw(casts, [wide, tall], seconds); });
    return out;
  }
  // over: how far down the sheet they begin.
  private byHand(shelves: ArenaShelves, sheet: Target, over: number): Placed[] {
    const { on, on: { canvas }, card: { gl } } = this, { all, wide, tall } = shelves;
    if (!all.length) { return []; }
    if (canvas.width !== wide || canvas.height !== tall) { [canvas.width, canvas.height] = [wide, tall]; }
    on.clearRect(0, 0, wide, tall);
    shelves.drawn(on);
    gl.bindTexture(gl.TEXTURE_2D, sheet.picture);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, over, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    return all.map(({ one, room, at: [x, y] }) => FigureSheet.placed({ one, room, at: [x, y + over] }, sheet));
  }
  // So that they are as sharp as if drawn on the canvas itself, their corner is on a whole point of both.
  // part: how large they are drawn there, of what they are on the canvas.
  private static placed({ one, room: { wide, tall, feet: [fx, fy] }, at: [x, y] }: Laid, sheet: Target,
    part = 1): Placed {
    const { put: [px, py], unit } = one, [left, top] = [Math.floor(px), Math.floor(py)];
    if (part < 1) {
      const feet = [fx / part, fy / part] as const, [l, t] = [px - feet[0], py - feet[1]];
      return { one, from: [x / sheet.wide, y / sheet.tall, (x + wide) / sheet.wide, (y + tall) / sheet.tall],
        to: [l, t, l + wide / part, t + tall / part], feet,
        square: [unit * part / sheet.wide, unit * part / sheet.tall] };
    }
    return { one, from: [x / sheet.wide, y / sheet.tall, (x + wide) / sheet.wide, (y + tall) / sheet.tall],
      to: [left - fx, top - fy, left - fx + wide, top - fy + tall], feet: [fx + px - left, fy + py - top],
      square: [unit / sheet.wide, unit / sheet.tall] };
  }
}
