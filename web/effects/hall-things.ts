import { ArenaEye } from '../arenas/arena-eye';
import type { OnStair, Thing } from '../arenas/arena-painter';
import type { Effect, Point, Rgb, View } from './effect-types';
import type { FigureSheet, Placed } from './figure-sheet';
import { GlCard } from './gl-card';
import { HallPictures } from './hall-pictures';
import { figure, mirror, outline, shade } from './hall-shader';
import type { LitFigure, Shadow } from './lit-figure';
import type { Pools } from './pools';
import { Quads } from './quads';

type Sunk = (at: Point) => number;
// What they are drawn by: the view; the light on the floor; the fires; how far from the eye a place is; and when.
export interface Hall { view: View; field: WebGLTexture; sky: readonly number[]; fires: readonly Effect[];
  deep: (y: number) => number; seconds: number;
  // The net of light that water throws (DR-705), where there is one.
  net?: WebGLTexture;
  // How those who are between two storeys are lit, where somebody is.
  light?: Pick<LitFigure, 'shadows' | 'lit'>;
  // Lower than how much, in squares, whoever stands there is edged, or they would be lost on sunlit earth.
  edges?: number;
  // Whoever plays, where others stand before them (Press): where on the canvas, in points, and how far off; how far
  // about them those are thinner, and by how much of themselves.
  veil?: { at: Point; deep: number; far: number; part: number } }

// Whoever stands on the floor and whatever lies there, with their shadows, and turned over in the water (OR-14180).
export class HallThings {
  private readonly quads: Quads;
  private readonly pictures: HallPictures;
  constructor(private readonly card: GlCard, readonly sheet: FigureSheet, readonly light: LitFigure,
    shown: (key: string) => WebGLTexture) {
    [this.quads, this.pictures] = [new Quads(card), new HallPictures(card, shown)];
  }
  // The shadow of each lies along the floor, from their feet the way it goes.
  shadows(all: readonly Placed[], { fires, seconds, deep: by, light = this.light }: Hall, deep: number): void {
    for (const p of all) {
      if (p.glows || p.one.burnt) { continue; }
      // Whoever lies on the floor is not so high off it.
      const { at, stair, short = 1, tall, body } = p.one, high = tall * (1 - 0.75 * (body?.lies ?? 0));
      const row = p.one.row ?? (stair && stair.edge === undefined ? at[1] : undefined);
      for (const s of light.shadows({ at, seconds, tall: high }, fires)) {
        // On a stair it falls on the steps about them, and none of those hides it.
        this.shadow(p, { ...s, long: s.long * short }, row === undefined ? deep : by(row + 3));
      }
    }
    this.people(shade);
  }
  // All of them that were told, by their sheet.
  private people(by: string, values: Parameters<GlCard['use']>[1] = {},
    more: Parameters<GlCard['use']>[2] = {}): void {
    if (this.quads.none) { return; }
    this.card.use(by, values, { shown: this.sheet.picture, ...more });
    this.quads.sent();
  }
  // The sixteen numbers that are the same for all of a box, written again for each: there are hundreds of them to a
  // frame.
  private readonly told = Array<number>(16).fill(0);
  // How many parts of it there are on a stair, each on the step that it falls on.
  private static readonly parts = 24;
  private shadow({ one: { at, stair, tall, unit, put }, from, feet, square }: Placed, { way, long, dark }: Shadow,
    deep: number): void {
    const { told, quads } = this, across = square[0], down = square[1], wide = (from[2] - from[0]) / across;
    const middle = from[0] + feet[0] / unit * across, line = from[1] + feet[1] / unit * down, [wx, wy] = way;
    // To its far end, which is a little past their head, and from side to side.
    const ahead = 1.05 * long * unit, aside = wide * unit, fx = wx * ahead, fy = wy * ahead, sx = -wy * aside,
      sy = wx * aside;
    const read = 1.05 * tall * 1.06 * down;
    told.fill(0);
    told[0] = dark; told[1] = across; told[2] = down; told[12] = 1.05; told[15] = deep;
    for (let i = 0; i < 4; i++) { told[8 + i] = from[i]!; }
    for (let i = 0, n = stair ? HallThings.parts : 1; i < n; i++) {
      const gone = i / n, far = (1 - gone) * 1.05 * long, next = far - 1.05 * long / n;
      if (stair && HallThings.under(at, stair, [wx * far, wy * far], (1 - gone) * tall)) { continue; }
      const bent = stair ? HallThings.bent(at, stair, [wx * far, wy * far]) * unit : 0;
      const on = stair ? HallThings.bent(at, stair, [wx * next, wy * next]) * unit : 0;
      quads.begins(put[0] + fx * (1 - gone) - sx / 2, put[1] + fy * (1 - gone) - sy / 2 + bent,
        middle - wide / 2 * across, line - read * (1 - gone));
      quads.across(sx, sy, wide * across, 0);
      quads.down(-fx / n, -fy / n + on - bent, 0, read / n);
      told[12] = 1.05 * (1 - gone);
      quads.stands(0, 0, -1.05 / n, 0);
      quads.tells(told);
    }
  }
  // Whether that part of them is still under the floor whose shade would fall on it, past the edge of the stair.
  private static under([x, y]: Point, { height }: OnStair, [dx, dy]: Point, high: number): boolean {
    return high < -2 * height([x, y]) && height([x + dx, y + dy]) === 0;
  }
  // How much further down the page than on a level floor the shadow of somebody on a stair is, so far from them.
  private static bent([x, y]: Point, { height }: OnStair, [dx, dy]: Point): number {
    return (height([x, y]) - height([x + dx, y + dy])) * ArenaEye.rise;
  }
  // sunk: how far down in water somebody at a place is, in squares; the line where they meet it is at their place.
  mirrors(all: readonly Placed[], { seconds }: Hall, { deep, sunk }: { deep: number; sunk: Sunk }): void {
    for (const { one: { at, tall, unit, put: [x, y] }, from, to, feet, square: [across, down] } of all) {
      const line = from[1] + (feet[1] / unit - sunk(at)) * down, far = tall * 1.15 - sunk(at);
      const wide = to[2] - to[0], { told, quads } = this;
      told.fill(0);
      told[0] = across; told[1] = seconds; told[12] = at[0] + (to[0] - x) / unit; told[13] = at[1];
      told[14] = at[1]; told[15] = deep;
      for (let i = 0; i < 4; i++) { told[8 + i] = from[i]!; }
      quads.begins(to[0], y, from[0], line);
      quads.across(wide, 0, from[2] - from[0], 0);
      quads.down(0, far * unit, 0, -far * down);
      quads.stands(wide / unit, 0, 0, far);
      quads.tells(told);
    }
    this.people(mirror);
  }
  figures(all: readonly Placed[], hall: Hall, water: Pools): void {
    if (!all.length) { return; }
    const { net, seconds, sky } = hall, { wide, tall } = this.sheet.size, edge = 1.7;
    const pale = Math.max(0, Math.min(0.85, (sky[3]! - 1) / 2));
    for (const p of all) {
      if (p.glows) { this.glow(p, hall.deep(p.one.at[1])); continue; }
      this.figure(p, hall, { sunk: water.sunk(p.one.at), near: net ? water.near(p.one.at) : 0 });
    }
    this.people(figure, { how: [seconds % 6400, pale, edge / wide, edge / tall], ...this.veiled(hall) },
      net && { net });
  }
  // Whoever plays again, as through a veil, over whatever hides them (DR-733): where nothing does it changes nothing.
  // In a press there is hardly any veil.
  through(all: readonly Placed[], hall: Hall, press: number): void {
    // Nobody is seen through the floor that they go down under.
    for (const p of all.filter(({ one }) => one.stair?.edge === undefined)) {
      this.figure(p, hall, { sunk: 0, near: 0, hidden: 0.75 + 0.2 * press });
    }
    this.people(figure, { how: [0, 0, 0, 0], ...this.veiled() });
  }
  private veiled({ veil }: Pick<Hall, 'veil'> = {}): { veil: number[]; thins: number[] } {
    const { at: [x, y], deep, far, part } = veil ?? { at: [0, 0], deep: 0, far: 1, part: 0 };
    // Whoever is no nearer than they are is as they were.
    return { veil: [x, this.card.tall - y, far, deep * 0.5 + 0.4999], thins: [part, 0, 0, 0] };
  }
  // Their outline over the press: so many points wide, in a colour, and so much of it. deep: how far off it is for the
  // card, by the row they stand on, where not before everything.
  outlined(all: readonly Placed[], { wide, colour, part, deep }:
  { wide: number; colour: Rgb; part: number; deep?: Hall['deep'] }): void {
    const { told } = this;
    for (const { from, to, square: [across, down], one: { unit, at: [, row] } } of all) {
      told.fill(0);
      told[0] = wide * across / unit; told[1] = wide * down / unit; told[2] = part; told[15] = deep?.(row) ?? 0;
      for (let i = 0; i < 4; i++) { told[8 + i] = from[i]!; }
      this.quads.add(to, from, told);
    }
    this.people(outline, { line: GlCard.part(colour) });
  }
  // A small light among them, as it is.
  private glow({ from, to }: Placed, deep: number): void {
    const { told } = this;
    told.fill(0);
    told[1] = 2; told[15] = deep;
    this.quads.add(to, from, told);
  }
  private figure({ one: { at, row = at[1], tall, unit, pale, seen, burnt, stair }, from, to, feet, square }: Placed,
    { fires, seconds, deep, light = this.light }: Hall,
    { sunk, near, hidden }: { sunk: number; near: number; hidden?: number }): void {
    const { dim, warm, bright } = light.lit({ at, seconds, tall }, fires), by = tall / 1.42;
    const line = sunk ? from[1] + (feet[1] / unit - sunk) * square[1] : 2;
    const { told, quads } = this, wide = to[2] - to[0], high = to[3] - to[1];
    told.fill(0);
    told[0] = burnt ? 1 + burnt : pale ? -pale : seen ? -1 - seen : bright ? -3 - bright
      : dim + (1 - dim) * (stair?.dark ?? 0);
    told[1] = hidden ? -1 : line; told[2] = hidden ?? 0.3; told[3] = near; told[14] = at[0] * 0.3; told[15] = deep(row);
    // Past the edge of the floor there is nothing of whoever goes down under it.
    if (stair?.edge !== undefined) {
      told[1] = from[1] + (stair.edge - to[1]) / high * (from[3] - from[1]); told[2] = 0;
    }
    told[12] = -feet[0] / unit / by; told[13] = -feet[1] / unit / by + 0.75;
    for (let i = 0; i < warm.length; i++) {
      const { from: way, strong, colour } = warm[i]!, n = 4 + i * 4;
      told[n] = way[0]; told[n + 1] = way[1]; told[n + 2] = strong; told[n + 3] = GlCard.packed(colour);
    }
    quads.begins(to[0], to[1] + sunk * unit, from[0], from[1]);
    quads.across(wide, 0, from[2] - from[0], 0);
    quads.down(0, high, 0, from[3] - from[1]);
    quads.stands(wide / unit / by, 0, 0, high / unit / by);
    quads.tells(told);
  }
  // lies: only their shadows, so far off.
  things(all: readonly Thing[], hall: Hall, lies?: number): void {
    for (const t of all) { this.thing(t, hall, lies); }
    this.pictures.sent(hall);
  }
  // It, or its shadow, which falls further off the higher it is.
  private thing(t: Thing, hall: Hall, lies?: number): void {
    const { view: { x, y, scale, wide, tall }, deep } = hall, shadow = lies !== undefined;
    const { key, picture: { width, height }, at: real, on: at = real, up, foot, unit } = t, by = scale / unit;
    const [l, top, w, h] = shadow ? t.shade : t.cut, [dx, dy] = shadow ? [up * 0.35, up * 0.25] : [0, -up];
    if (!w) { return; }
    const [left, over] = [x + (at[0] + dx) * scale - foot[0] * by, y + (at[1] + dy) * scale - foot[1] * by];
    if (left > wide || over > tall || left + w * by < 0 || over + h * by < 0) { return; }
    this.pictures.add(key, [[l / width, top / height, (l + w) / width, (top + h) / height],
      [left, over, left + w * by, over + h * by]], { part: 1, lit: shadow ? 0 : 1, fires: 0.85,
      deep: lies ?? deep(real[1]), read: [(x + at[0] * scale) / wide, 1 - (y + (at[1] + 0.2) * scale) / tall] }, hall);
  }
}
