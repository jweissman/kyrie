import { ArenaLens } from '../arena-lens';
import { ArenaFigure } from '../arena-figure';
import type { Arena } from '../arena-types';
import type { Stood } from '../arena-painter';
import type { Point } from '../../effects/effect-types';
import { HallPainter } from '../../effects/hall-painter';
import type { Shown } from '../../effects/spells/fire-parts';
import { FigurePlayed } from '../figure/figure-played';
import type { HallFloor } from '../hall/hall-floor';
import { HallTiles } from '../hall/hall-floor';
import { Peoples } from '../beasts/peoples';

// Somebody on the stage: who, where, which way they face, and what they are at (Body). up: how high they are thrown.
export interface Somebody { id: string; of: string; at: Point; up?: number; facing: number; swing?: number;
  cast?: number; hurt?: number; lies?: number; burnt?: number; pale?: number }

// A moment of what is played there. aside: how far the view is put from its middle.
export interface Played { size: readonly [number, number]; points: number; seconds: number;
  people: readonly Somebody[]; seen: Shown; aside?: Point }

// The stage on which spells are seen (DR-717): the floor of a hall in its own dark, with the same painter, the same
// people and the same slant as when it is played.
export class SpellHall {
  // How many squares are seen across it, as a hall has them (HallPage.across).
  static readonly across = 28;
  private static readonly dusk = 0.85;
  readonly painter: HallPainter;
  private readonly lens = new ArenaLens(true);
  private readonly floor: HallFloor;
  constructor(private readonly arena: Arena, private readonly middle: Point, who: readonly string[]) {
    this.painter = new HallPainter(gl => new FigurePlayed(gl, who));
    this.floor = HallTiles.of(arena, this.lens, this.painter, false);
  }
  async ready(canvas: readonly [number, number]): Promise<void> {
    const wait = async (): Promise<void> => { await new Promise(done => { setTimeout(done, 4); }); };
    await Promise.all([this.painter.ahead({ arena: this.arena, canvas }, wait, () => true), this.floor.ready?.()]);
  }
  private static size(of: string): { tall: number; wide: number } {
    if (of === 'mage') { return { tall: ArenaFigure.tall, wide: ArenaFigure.wide }; }
    return of in Peoples.met ? Peoples.room(of) : of === 'ogre' ? { tall: 2.9, wide: 1.5 } : { tall: 1.5, wide: 0.8 };
  }
  draw({ size: [wide, tall], points, seconds, people, seen, aside = [0, 0] }: Played): void {
    const { lens, arena, middle } = this, canvas = [Math.round(wide * points), Math.round(tall * points)] as const;
    lens.points = points; lens.sharpest = Infinity;
    lens.of(arena.box, [wide, tall]);
    lens.scale = Math.floor(wide / SpellHall.across * points) / points;
    lens.at = [middle[0] + aside[0], middle[1] + aside[1]];
    lens.resting = true;
    const { tiles, over } = this.floor.laid({ size: [wide, tall], points, by: [], ms: 1000 });
    const who = people.map(({ id, of, at, up = 0, facing, swing, cast, hurt, lies, burnt, pale }): Stood => {
      const [x, y] = lens.view(at), { tall: high, wide: broad } = SpellHall.size(of);
      return { id, at, put: [x * points, (y - up * lens.scale) * points], unit: lens.scale * points, tall: high,
        wide: broad * (lies || swing || cast ? 2 : 1.2), burnt, pale, draw: SpellHall.none,
        body: { of, facing, gone: 0, pace: 0, swing, cast, hurt, lies } };
    }).sort((a, b) => a.at[1] - b.at[1]);
    this.painter.paint({ view: lens, points, seconds, still: false, size: [wide, tall], arena, who, canvas, tiles, over,
      things: who, rings: [], holes: [], marks: seen.lights, spells: seen, dusk: SpellHall.dusk });
  }
  private static none(this: void): void { /* The card draws everybody here. */ }
}
