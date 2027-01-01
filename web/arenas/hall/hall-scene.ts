import type { Point } from 'kyr-cartographer';
import { ArenaFigure, type Look } from '../arena-figure';
import type { ArenaLens } from '../arena-lens';
import type { Frame, Picture, Stood, Thing, Tile } from '../arena-painter';
import { ArenaPerson } from '../arena-person';
import type { Box } from '../arena-types';
import { HallHurts } from './hall-hurts';
import { HallMarks } from './hall-marks';
import { HallPictures } from './hall-pictures';
import type { HallPlay } from './hall-play';
import { HallRats } from './hall-rats';
import { HallRoom } from './hall-room';
import { HallSparks } from './hall-sparks';

// How the page is just now: its size, its canvas's, and how many points of that there are to one of the page's.
export interface Page { size: [number, number]; canvas: readonly [number, number]; points: number; seconds: number;
  still: boolean }
// The pictures made for one size of square.
interface Made { unit: number; floor: Picture; rats: HTMLCanvasElement }

// The plain hall as it is told to a painter of arenas, in the same plain values as any other (Frame), so that the bare
// painter and the full one can each draw it, and neither is known to the play.
export class HallScene {
  readonly arena = HallRoom.arena();
  private readonly look: Look;
  private readonly bolt = HallPictures.bolts();
  private readonly spark = HallPictures.sparks();
  private readonly digits = HallPictures.digits();
  private readonly walls: readonly Tile[];
  private made?: Made;
  constructor(private readonly play: HallPlay, private readonly lens: ArenaLens) {
    const mage = new ArenaPerson({ mage: { ...ArenaPerson.nobody, holds: 'staff' } });
    mage.becomes('mage');
    this.look = mage.look;
    this.walls = HallScene.walls();
  }
  // Each wall by its foot's shadow, its face, its top and the edge of that; and a dark way in for the rats.
  private static walls(): Tile[] {
    const { high, walls, doors, size: [, down] } = HallRoom, inks = { shade: 'rgba(10, 9, 12, .38)', face: '#3b3835',
      top: '#57534d',
      edge: '#6d685f', door: '#0e0d10' };
    const all = Object.fromEntries(Object.entries(inks).map(([name, ink]) => [name, HallPictures.flat(ink)]));
    const laid: [of: keyof typeof inks, at: Box][] = [];
    for (const [x, y, w, h] of walls) {
      if (y + h < down) { laid.push(['shade', [x, y + h, w + 0.3, 0.45]]); }
      laid.push(['face', [x, y + h - high, w, high]], ['top', [x, y - high, w, h]],
        ['edge', [x, y + h - high - 0.05, w, 0.05]]);
    }
    for (const [x, y] of doors) { laid.push(['door', [x - 0.6, y - 1, 1.2, 1]]); }
    return laid.map(([of, at]) => ({ key: `hall/${of}`, picture: all[of]!, at, part: 1 }));
  }
  // The pictures for the size that is seen, made again once the view has come to another.
  private pictures(points: number): Made {
    const { lens } = this, unit = Math.round(lens.scale * points);
    if (!this.made || (this.made.unit !== unit && lens.resting)) {
      this.made = { unit, floor: HallPictures.floor(unit), rats: HallPictures.rats(unit) };
    }
    return this.made;
  }
  // The floor, in pieces, as much of it as is in view.
  private tiles([wide, tall]: readonly [number, number], { unit, floor: picture }: Made): Tile[] {
    const { lens } = this, { across } = HallPictures, [W, H] = HallRoom.size, out: Tile[] = [];
    const [l, t] = lens.square([0, 0]), [r, b] = lens.square([wide, tall]);
    for (let y = Math.max(0, Math.floor(t / across)) * across; y < Math.min(b, H); y += across) {
      for (let x = Math.max(0, Math.floor(l / across)) * across; x < Math.min(r, W); x += across) {
        out.push({ key: `hall/floor/${unit}`, picture, at: [x, y, across, across], part: 1 });
      }
    }
    return [...out, ...this.walls];
  }
  private put(at: Point, points: number): [number, number] {
    const [x, y] = this.lens.view(at);
    return [this.lens.put(x) * points, this.lens.put(y) * points];
  }
  private stood(points: number): Stood[] {
    const { play: { walk, swing, arm, aim }, lens, look } = this, unit = lens.scale * points;
    const how = { facing: walk.facing, gone: walk.gone, pace: walk.pace, swing };
    const bearing = { ...how, look, ...arm && { casts: { aim, up: arm } } };
    return [{ id: 'walker', at: walk.at, put: this.put(walk.at, points), unit, tall: ArenaFigure.tall,
      wide: ArenaFigure.wide, draw: ArenaFigure.as.bind(ArenaFigure, bearing), body: { of: 'mage', ...how } }];
  }
  private sparks([wide, tall]: readonly [number, number]): Thing[] {
    const { size: [w, h], unit, foot } = HallPictures.spark, { lens, play: { sparks: { all } } } = this;
    const out: Thing[] = [], [l, t] = lens.square([0, 0]), [r, b] = lens.square([wide, tall]);
    for (const lit of all.values()) {
      const [x, y] = lit.at;
      if (x < l || x > r || y < t || y > b) { continue; }
      // Small as it comes, and so more points to a square.
      out.push({ key: 'hall/spark', picture: this.spark, cut: [0, 0, w, h], shade: [w, 0, w, h], foot,
        unit: unit / Math.max(0.1, HallSparks.size(lit)), at: lit.at, up: 0.18, wide: 0.15 });
    }
    return out;
  }
  private bolts(): Thing[] {
    const { size, unit, foot } = HallPictures.bolt, [w, h] = size;
    return this.play.bolts.all.map(bolt => ({ key: 'hall/bolt', picture: this.bolt, cut: [0, 0, w, h],
      shade: [w, 0, w, h], foot, unit, at: bolt.at, up: bolt.up, wide: 0.2,
      mark: HallMarks.bolt(bolt) }) satisfies Thing);
  }
  // What they have lost of late, over whoever stands by them. It stands where they do, a hair nearer the eye, and is
  // put aside on its picture alone, or a wall beside them would hide it.
  private hurts(): Thing[] {
    const { digits: picture, play: { hurts: { all }, walk: { at: [x, y] } } } = this;
    const { size: [w, h], unit, foot: [middle, line], none } = HallPictures.digit;
    return all.flatMap(hurt => hurt.digits.map((n, i) => {
      const aside = hurt.aside + (i - (hurt.digits.length - 1) / 2) * 0.3;
      return { key: 'hall/digits', picture, cut: [n * w, hurt.wound ? h : 0, w, h], shade: [...none],
        foot: [middle - aside * unit, line], unit, at: [x, y + 0.02], up: HallHurts.up(hurt),
        wide: 0.2 } satisfies Thing;
    }));
  }
  private rats({ size: [wide, tall], still }: Pick<Page, 'size' | 'still'>, { unit, rats: picture }: Made): Thing[] {
    const { lens, play: { rats: { all } } } = this, { ways, steps, whole } = HallPictures.rat, out: Thing[] = [];
    const one = picture.width / ways, [l, t] = lens.square([0, 0]), [r, b] = lens.square([wide, tall]);
    for (const rat of all.values()) {
      const at = HallRats.seen(rat), x = Math.round(rat.facing / (2 * Math.PI) * ways + 4 * ways) % ways;
      if (at[0] < l - 1 || at[0] > r + 1 || at[1] < t - 1 || at[1] > b + 1) { continue; }
      const y = rat.dead === undefined ? Math.floor(rat.gone / whole * steps) % steps : steps;
      out.push({ key: `hall/rats/${unit}`, picture, cut: [x * one, y * one, one, one], shade: [0, 0, 1, 1],
        foot: [one / 2, one / 2], unit, at, up: 0, wide: 0.5, body: { of: 'rat', facing: rat.facing,
          gone: rat.gone, pace: HallRats.runs(rat) ? 1 : 0, lies: HallRats.down(rat),
          ...!still && { hurt: HallMarks.hurt(rat) }, tall: 0.25 } });
    }
    return out;
  }
  frame({ size, canvas, points, seconds, still }: Page): Frame {
    const { play, play: { walk, swing, ready, wards }, lens, arena } = this, made = this.pictures(points);
    const who = this.stood(points);
    const things = [...this.rats({ size, still }, made), ...this.sparks(size), ...who, ...this.bolts()]
      .sort((a, b) => a.at[1] - b.at[1]);
    for (const lost of this.hurts()) { things.push(lost); }
    return { view: lens, points, seconds, still, size, arena, who, canvas, tiles: this.tiles(size, made), over: [],
      things, marks: HallMarks.all(play, still), rings: [{ at: walk.at, wide: 0.55, through: 0.6, part: ready },
        // The blows that a shield has yet to stop, as so much of a wider ring.
        ...wards ? [{ at: walk.at, wide: 0.78, part: Math.min(1, wards / 6) }] : [],
        ...walk.goal ? [{ at: walk.goal, wide: 0.3 }] : []], holes: [],
      ...swing && { swing: { at: walk.at, facing: walk.facing, part: swing } } };
  }
}
