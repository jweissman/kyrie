import type { Point } from '../plan-types';
import { Brush, type Colour } from './brush';
import { Dice } from './dice';
import { OpenSky } from './open-sky';
import type { Sheet } from './sheet';
import { ThingBrush } from './thing-brush';

// What is seen past a gate that is shut: the ground falls away from it, and far below are the roofs of a town by night,
// smaller and smaller, with a light here and there, and the road going down among them. Nobody goes there, and it is
// no part of the floor: it lies under all that is drawn of that, and goes off into the dark.
export class Vista {
  // How far down the page it goes, in squares.
  static readonly deep = 17;
  private static readonly slate: readonly Colour[] = [[96, 102, 120], [112, 98, 96], [88, 96, 108], [118, 108, 104]];
  private static readonly ground: Colour = [30, 40, 38];
  private readonly on: Brush;
  private readonly dice: Dice;
  private constructor(private readonly sheet: Sheet, private readonly at: Point, private readonly wide: number) {
    this.on = sheet.brush(); this.dice = new Dice(Math.round(wide * 131) + 17);
  }
  static over(rgba: Uint8ClampedArray, sheet: Sheet): void {
    for (const { at, wide } of sheet.plan.shapes?.views ?? []) {
      const [x, y] = at, { left, top, across, down } = sheet.from;
      if (y > top + down || y + this.deep < top || x + 2 * this.deep < left || x - 2 * this.deep > left + across) {
        continue;
      }
      const vista = new Vista(sheet, at, wide);
      vista.town(); vista.laid(rgba);
    }
  }
  // How far along the road is, so far down; and how large a house there is.
  private bend(v: number): number { return this.at[0] + 1.5 * Math.sin(v * 0.42) * (v / Vista.deep) ** 0.8 * 2.2; }
  private half(v: number): number { return this.wide * 0.5 * (1 - 0.86 * (v / Vista.deep) ** 0.45); }
  private static size(v: number): number { return 1.9 * (1 - 0.72 * v / Vista.deep); }
  private town(): void {
    const { on, dice, at: [, y] } = this, { deep } = Vista;
    const road = Array.from({ length: 40 }, (_, i) => i / 39 * deep);
    on.shape([...road.map((v): Point => [this.bend(v) - this.half(v), y + v]),
      ...road.reverse().map((v): Point => [this.bend(v) + this.half(v), y + v])], { colour: [150, 142, 134] });
    for (let v = 3.4; v < deep;) {
      const size = Vista.size(v), reach = 5 + v * 0.95;
      for (let x = -reach + dice.next() * size; x < reach; x += size * dice.between(1.05, 1.55)) {
        if (Math.abs(x + this.at[0] - this.bend(v)) < this.half(v) + size * 0.75 || dice.next() < 0.14) { continue; }
        this.house([this.at[0] + x, y + v + dice.either(size * 0.18)], size * dice.between(0.75, 1.1));
      }
      v += size * 0.98;
    }
  }
  // Two slopes of slate with the moon on the one of them, a gable end under them, and perhaps somebody awake.
  private house([x, y]: Point, size: number): void {
    const { on, dice } = this, { of3 } = ThingBrush, own = Vista.slate[Math.floor(dice.next() * 4)]!;
    const [half, high] = [size * 0.46, size * 0.5], level = dice.next() < 0.5;
    on.shape([[x - half + size * 0.16, y + high * 0.3], [x + half + size * 0.28, y + high * 0.3],
      [x + half + size * 0.28, y + high * 1.5], [x - half + size * 0.16, y + high * 1.5]],
    { colour: [6, 8, 14], dark: 0.6 });
    on.box([x - half, y, 2 * half, high], { colour: of3([86, 80, 78], 0.7) }, 0);
    if (level) {
      on.box([x - half * 1.1, y - high, 2.2 * half, high * 0.62], { colour: of3(own, 1.15) }, 0);
      on.box([x - half * 1.1, y - high * 0.38, 2.2 * half, high * 0.55], { colour: of3(own, 0.66) }, 0);
    } else {
      on.shape([[x - half, y], [x, y - high * 0.8], [x + half, y]], { colour: of3([86, 80, 78], 0.7) });
      on.shape([[x - half * 1.15, y], [x, y - high * 0.85], [x, y - high * 1.9], [x - half * 1.15, y - high * 1.05]],
        { colour: of3(own, 1.15) });
      on.shape([[x + half * 1.15, y], [x, y - high * 0.85], [x, y - high * 1.9], [x + half * 1.15, y - high * 1.05]],
        { colour: of3(own, 0.62) });
    }
    if (dice.next() > 0.42) { return; }
    for (const u of dice.next() < 0.4 ? [-0.5, 0.35] : [dice.either(0.5)]) {
      on.box([x + u * half - size * 0.07, y + high * 0.3, size * 0.15, size * 0.2],
        { colour: [255, 186, 96], glow: true }, 0);
    }
  }
  private laid(rgba: Uint8ClampedArray): void {
    const { sheet: { wide, tall, unit, from: { left, top } }, on: { paint, glow }, at: [x, y] } = this;
    const [from, to] = [Math.max(0, Math.floor((y - 1 - top) * unit)), Math.min(tall, (y + Vista.deep - top) * unit)];
    for (let j = from; j < to; j++) {
      const v = (j + 0.5) / unit + top - y, fall = Math.max(0, 1 - Math.max(0, v) / Vista.deep) ** 0.65;
      for (let i = 0, s = j * wide; i < wide; i++, s++) {
        const p = s * 4, was = rgba[p + 3]! / 255;
        const aside = Math.abs((i + 0.5) / unit + left - x) / (6 + 0.9 * Math.max(0, v));
        const much = fall * Math.min(1, Math.max(0, (1.25 - aside) * 1.6)) * (1 - was);
        if (much <= 0.004) { continue; }
        const solid = paint[p + 3]!, all = was + much;
        for (let k = 0; k < 3; k++) {
          const own = glow[s] ? paint[p + k]! : (paint[p + k]! * solid + Vista.ground[k as 0] * (1 - solid))
            * OpenSky.night[k as 0] * 1.25;
          rgba[p + k] = (rgba[p + k]! * was + own * much) / all;
        }
        rgba[p + 3] = all * 255;
      }
    }
  }
}
