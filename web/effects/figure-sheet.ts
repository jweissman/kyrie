import type { Stood, Thing } from '../arenas/arena-painter';
import type { Box, View } from './effect-types';
import type { GlCard, Target } from './gl-card';
import { SmoothTarget } from './smooth-target';

// Where somebody's picture is on the sheet, to a part of it; where it goes on the canvas, in points; where in it the
// middle of their feet is, in points; and how much of the sheet a square of the floor is, each way.
export interface Placed {
  one: Stood; from: Box; to: Box; feet: readonly [number, number]; square: readonly [number, number];
}
// Somebody to be drawn by the card, and where on the sheet their feet are, in points.
export interface Cast { one: Stood; feet: readonly [number, number] }
// Whoever can draw bodies in the round on a sheet so large, its first row the uppermost (web/arenas/figure). It takes
// the card up with its own programs and corners, and leaves it with none.
export interface Crowd {
  // All that it must make first, while the page goes on: wait is until the page has had its turn; onto has something
  // drawn on a sheet such as they will have, which nobody sees.
  ahead(wait: () => Promise<unknown>, onto: (drawn: () => void) => void): Promise<void>;
  draws(one: Pick<Stood, 'body'>): boolean;
  draw(all: readonly Cast[], sheet: readonly [number, number], seconds: number): void;
}
// How much room somebody takes up on the sheet, and where their feet are in it; all in whole points.
interface Room { wide: number; tall: number; feet: readonly [number, number] }
interface Laid { one: Stood; room: Room; at: readonly [number, number] }
interface Shelves { all: Laid[]; wide: number; tall: number }

// Whoever stands there, all on one small sheet that is made anew for every frame: those who have a body in the round
// by the card itself, and the rest by their own hand on a canvas, which the card is sent.
export class FigureSheet {
  private readonly on = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  private static readonly wide = 1024;
  // How far from somebody the longest shadow goes, in squares.
  private static readonly far = 5;
  private made?: Target;
  private readonly smooth: SmoothTarget;
  constructor(private readonly card: GlCard, private readonly crowd?: Crowd) { this.smooth = new SmoothTarget(card); }
  get picture(): WebGLTexture { return this.made!.picture; }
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
    const { body, at, key, wide } = t as Thing;
    if ('draw' in t || !body) { return t; }
    const stood = { id: key, at, put: [x + at[0] * scale, y + at[1] * scale] as [number, number], unit: scale,
      tall: body.tall, wide, body, draw: FigureSheet.none };
    return this.crowd?.draws(stood) ? stood : t;
  }
  private static none(this: void): void { /* The card draws it, or its own picture is drawn. */ }
  // Those alone who are in view, or whose shadow may be.
  place(all: readonly Stood[], seconds = 0): Placed[] {
    const who = all.filter(one => this.near(one));
    if (!who.length) { return []; }
    const round = this.shelved(who.filter(one => this.crowd?.draws(one)));
    const hand = this.shelved(who.filter(one => !this.crowd?.draws(one)));
    const sheet = this.sheet(Math.max(round.wide, hand.wide), round.tall + hand.tall);
    const placed = new Map([...this.byCard(round, sheet, seconds), ...this.byHand(hand, sheet, round.tall)]
      .map(p => [p.one, p]));
    return who.map(one => placed.get(one)!);
  }
  private near({ put: [x, y], unit }: Stood): boolean {
    const { width, height } = this.card.canvas, far = FigureSheet.far * unit;
    return x > -far && y > -far && x < width + far && y < height + far;
  }
  // Side by side on shelves, one under another.
  private shelved(who: readonly Stood[]): Shelves {
    let [x, y, row, wide] = [0, 0, 0, 0];
    const all = who.map((one): Laid => {
      const room = FigureSheet.room(one);
      if (x && x + room.wide > FigureSheet.wide) { [x, y, row] = [0, y + row, 0]; }
      const at = [x, y] as const;
      x += room.wide; row = Math.max(row, room.tall); wide = Math.max(wide, x);
      return { one, room, at };
    });
    return { all, wide, tall: y + row };
  }
  // No smaller than it has been, so that it is seldom made.
  private sheet(wide: number, tall: number): Target {
    const { made } = this, [w, h] = [[wide, made?.wide ?? 0], [tall, made?.tall ?? 0]]
      .map(([now, was]) => Math.max(was!, Math.ceil(now! / 128) * 128));
    return this.made = this.card.target(made, w!, h!);
  }
  private byCard({ all, wide, tall }: Shelves, sheet: Target, seconds: number): Placed[] {
    if (!all.length) { return []; }
    const out = all.map(l => FigureSheet.placed(l, sheet));
    const casts = out.map(({ one, feet: [x, y] }, i): Cast => ({ one, feet: [all[i]!.at[0] + x, all[i]!.at[1] + y] }));
    this.smooth.onto(sheet, [wide, tall], () => { this.crowd!.draw(casts, [wide, tall], seconds); });
    return out;
  }
  // over: how far down the sheet they begin.
  private byHand({ all, wide, tall }: Shelves, sheet: Target, over: number): Placed[] {
    const { on, on: { canvas }, card: { gl } } = this;
    if (!all.length) { return []; }
    if (canvas.width !== wide || canvas.height !== tall) { [canvas.width, canvas.height] = [wide, tall]; }
    on.clearRect(0, 0, wide, tall);
    const out = all.map(({ one, room, at: [x, y] }) => {
      const put = FigureSheet.placed({ one, room, at: [x, y + over] }, sheet);
      on.save();
      on.beginPath(); on.rect(x, y, room.wide, room.tall); on.clip();
      one.draw(on, [x + put.feet[0], y + put.feet[1]], one.unit);
      on.restore();
      return put;
    });
    gl.bindTexture(gl.TEXTURE_2D, sheet.picture);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, over, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    return out;
  }
  // As much room as they may take up with what they hold; the more for a body in the round that strikes or lies.
  private static room({ tall, wide, unit, body }: Stood): Room {
    const far = body && (body.swing || body.lies) ? tall * 1.2 : 0;
    const [aside, over, under] = [Math.max(tall * 0.85, wide * 1.2, far), Math.max(tall * 1.35, wide * 1.2, far),
      Math.max(tall * 0.36, wide * 1.15, far)].map(n => Math.ceil(n * unit)) as [number, number, number];
    return { wide: aside * 2 + 2, tall: over + under + 2, feet: [aside + 1, over + 1] };
  }
  // So that they are as sharp as if drawn on the canvas itself, their corner is on a whole point of both.
  private static placed({ one, room: { wide, tall, feet: [fx, fy] }, at: [x, y] }: Laid, sheet: Target): Placed {
    const { put: [px, py], unit } = one, [left, top] = [Math.floor(px), Math.floor(py)];
    return { one, from: [x / sheet.wide, y / sheet.tall, (x + wide) / sheet.wide, (y + tall) / sheet.tall],
      to: [left - fx, top - fy, left - fx + wide, top - fy + tall], feet: [fx + px - left, fy + py - top],
      square: [unit / sheet.wide, unit / sheet.tall] };
  }
}
