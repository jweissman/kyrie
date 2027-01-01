import type { Box, FloorPlan } from '../plan-types';
import { PlanBounds } from '../plan-bounds';
import type { Brush } from './brush';
import { FloorStone } from './floor';
import { Field } from './field';
import { GlassLight } from './glass/glass-light';
import { HouseWalls } from './house-walls';
import { Land } from './land';
import { Lamplight } from './light';
import { Marks, type Wet } from './marks';
import { Moonlight, type Fallen } from './moonlight';
import { OpenSky } from './open-sky';
import { Outside } from './outside';
import { Panes } from './panes';
import { Raised } from './raised';
import { Rooted } from './rooted';
import { Shade } from './shade';
import { Sheet } from './sheet';
import { Things } from './things';
import type { Lamp } from './thing-brush';
import { Tiers } from './tiers';
import { Vista } from './vista';
import { Walls } from './walls';
import { DoorsAndStairs } from './ways';

// A picture: red, green, blue and how solid, for every point, row by row; and the box of the plan it is of, in squares.
export interface Picture { wide: number; tall: number; rgba: Uint8ClampedArray<ArrayBuffer>; box: Box }

// part: so much of the whole and no more, in whole squares of the plan; it is the same there as the whole is. close: to
// be looked at from so near that a square is some fifty points, so that its stone has a finer grain.
// cold: its fires are down to their coals, and no light of theirs is on it but of those that are steady (Lamp), for
// whoever lights it themselves (Fires).
export interface Asked { part?: Box; close?: boolean; cold?: boolean }

// A floor drawn as if it were built small and lit: its stone, what lies on it and stands on it, the walls behind it
// standing and those before it cut low. It is made once of a plan; the lantern of the company is hung in it after, so
// that a step from room to room costs no more than that.
export class PlanRelief {
  readonly sheet: Sheet;
  readonly stone: Float32Array;
  readonly things: Brush;
  readonly walls: Walls;
  readonly outside: Outside;
  // The land about a building that is told as a record; under the ground there is none.
  readonly land?: Land;
  readonly shade: Shade;
  readonly lamps: Field;
  // Those of them that are fires on their coals.
  readonly fires: readonly Lamp[];
  // The light of them that comes to a wall.
  readonly wallLamps: Field;
  // How much of the floor is open, four points to a square.
  readonly small: Field;
  readonly lamplight: Lamplight;
  // Of a house that is lived in: how its walls look within, and the night's light through its windows.
  readonly house?: HouseWalls;
  readonly panes?: Panes;
  // Of a room with coloured glass: how it is lit.
  readonly glass?: GlassLight;
  readonly moon: readonly Fallen[];
  // Of a floor that is part under the sky: how that is lit.
  readonly sky?: OpenSky;
  private readonly part?: Box;
  private share?: Field;
  // Of a part, how far about it is painted as well, in squares, and left off again: as far as light comes, or shadow.
  private static readonly about = 14;
  // unit: how many points a square is across, a whole number.
  constructor(readonly plan: FloorPlan, unit: number, { part, close, cold }: Asked = {}) {
    const all = PlanRelief.box(plan), { about } = PlanRelief, fine = Lamplight.fine;
    const [left, top, across, down] = part
      ? [part[0] - about, part[1] - about, part[2] + 2 * about, part[3] + 2 * about] : all;
    this.sheet = new Sheet(plan, unit, { left, top, across, down },
      { corner: plan.shapes?.framed ? plan.from : [all[0], all[1]], ...close && { close }, ...cold && { cold },
        ...part && { part } });
    if (part) { this.part = part; }
    const { sheet } = this, lies = sheet.brush();
    this.things = sheet.brush();
    const wet = plan.shapes && this.marked(lies);
    const lamps = Things.of(plan, { on: this.things, lies, cold }).filter(lamp => !(cold && lamp.fire && !lamp.steady));
    DoorsAndStairs.of(sheet, this.things, lies);
    this.walls = new Walls(sheet);
    this.outside = new Outside(sheet, this.walls);
    this.small = sheet.open.small(unit / fine, across * fine, down * fine);
    if (plan.shapes && plan.shapes.land !== 'under') { this.land = new Land(sheet, plan.shapes.land, this.small); }
    this.stone = FloorStone.of(sheet, lies, wet, this.land);
    if (this.land) { Tiers.of(sheet, this.land); Land.drift(sheet, this.stone, this.small); }
    this.shade = new Shade(sheet, this.things, this.small, this.walls);
    if (plan.shapes?.theme === 'manor') { this.house = new HouseWalls(sheet); }
    if (plan.shapes?.windows?.length) { this.panes = new Panes(sheet); }
    const glass = GlassLight.of(sheet, this.things);
    if (glass) { this.glass = glass; }
    this.moon = [...Moonlight.of(sheet, this.small), ...Rooted.dappled(sheet)];
    const sky = OpenSky.of(sheet);
    if (sky) { this.sky = sky; }
    this.lamplight = new Lamplight(sheet, this.small);
    this.fires = lamps.filter(lamp => lamp.bare);
    this.lamps = this.lamplight.of(lamps);
    if (wet?.lava.at.some(v => v > 0)) { this.lamps.more(wet.lava.blurred(fine * 1.2), 1.1); }
    this.wallLamps = this.beside(this.lamps);
  }
  // The light that comes to a wall is that of the floor beside it.
  beside(light: Field): Field {
    const { small } = this, sum = new Field(small.wide, small.tall);
    for (let s = 0; s < sum.at.length; s++) { sum.at[s] = light.at[s]! * small.at[s]!; }
    const out = sum.blurred(2), share = this.share ??= small.blurred(2);
    for (let s = 0; s < out.at.length; s++) { out.at[s]! /= share.at[s]! + 0.01; }
    return out;
  }
  // The same in two: the floor with no sun, and the light of the sun through its coloured glass, black where there is
  // none.
  // The one added to the other is the whole to the last bit, and so much of the light is as much of the sun: whoever
  // shows the floor lays the light on as it is kept, and dims it as a cloud goes by, and works out nothing of it.
  sunlight(here?: string): { still: Picture; sun: Picture } {
    const still = this.picture(here, 0), sun = this.picture(here);
    for (let s = 0; s < sun.rgba.length; s++) {
      sun.rgba[s] = s % 4 === 3 ? 255 : still.rgba[s - s % 4 + 3] ? sun.rgba[s]! - still.rgba[s]! : 0;
    }
    return { still, sun };
  }
  // What a building has lying on its floors, laid on lies; and where of that there is water, or what is as wet.
  private marked(lies: Brush): Record<Wet, Field> {
    const { sheet } = this, [water, lava, ice] = [sheet.coarse(), sheet.coarse(), sheet.coarse()];
    Marks.of(sheet, lies, { water, lava, ice });
    return { water: water.field, lava: lava.field, ice: ice.field };
  }
  // What of the plan is drawn on: all of the floor, and about it as far as the rock is seen.
  static box(plan: FloorPlan): Box {
    const [x, y, w, h] = PlanBounds.of(plan), { shapes } = plan;
    // Of a place in the open as much is drawn as is seen of the land about it.
    const far = !shapes || shapes.land === 'under' ? 3 : shapes.marks.some(m => m.lies === 'ground') ? 9 : 5;
    const [right, foot] = (shapes?.views ?? []).reduce(([a, b], { at }) => [a, Math.max(b, at[1] + Vista.deep)],
      [x + w + far, y + h + far]);
    return [x - far, y - far, right - x + far, Math.ceil(foot) - y + far];
  }
  // So much of the plan as its picture is of.
  get seen(): Box {
    const { part, sheet: { from: { left, top, across, down } } } = this;
    return part ?? [left, top, across, down];
  }
  // here: the room the company is in, lit by its lantern. sun: how much of it there is outside, where coloured glass
  // lights a room.
  picture(here?: string, sun = 1): Picture {

    const { sheet: { wide, tall, unit, from }, part } = this;
    const { rgba } = new Raised(this, this.lamplight.lantern(this.plan, here), sun);
    Rooted.over(rgba, this);
    Vista.over(rgba, this.sheet);

    if (!part) { return { wide, tall, rgba, box: [from.left, from.top, from.across, from.down] }; }
    const [w, h] = [part[2] * unit, part[3] * unit], off = PlanRelief.about * unit;
    const out = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      const at = ((y + off) * wide + off) * 4;
      out.set(rgba.subarray(at, at + w * 4), y * w * 4);
    }
    return { wide: w, tall: h, rgba: out, box: part };
  }
}
