import type { Point } from 'kyr-cartographer';
import { ArenaFigure } from './arena-figure';
import type { Stood } from './arena-layer';
import type { ArenaLens } from './arena-lens';
import type { ArenaPainter, Thing } from './arena-painter';
import type { ArenaPlay } from './arena-play';
import { ArenaRatFigure } from './arena-rat-figure';
import { ArenaStrips } from './arena-strips';
import { ArenaThings } from './arena-things';
import type { Strip } from './arena-types';

type Both = readonly [number, number];

// All that stands on the floor of an arena just now, put where the lens sees it, for whoever draws it: who walks there
// and the rats, and whatever is loose.
export class ArenaStanding {
  private readonly strips: ArenaStrips;
  constructor(readonly play: ArenaPlay, private readonly lens: ArenaLens, painter: ArenaPainter, wake: () => void) {
    this.strips = new ArenaStrips(play, painter, wake);
  }
  drop(): void { this.strips.drop(); }
  // Whether a place is in view, with so many squares over.
  private sees(at: Point, [wide, tall]: Both, more = 2): boolean {
    const [x, y] = this.lens.view(at), by = more * this.lens.scale;
    return x > -by && y > -by && x < wide + by && y < tall + by;
  }
  private put(at: Point, points: number): [number, number] {
    const [x, y] = this.lens.view(at);
    return [this.lens.put(x) * points, this.lens.put(y) * points];
  }
  // points: the canvas's to one of the page's.
  who(points: number, size: Both): Stood[] {
    const { play, lens } = this, { bearing } = play, unit = lens.scale * points, { at } = bearing;
    const out: Stood[] = [{ id: 'walker', at, put: this.put(at, points), unit, tall: ArenaFigure.tall, wide: ArenaFigure.wide,
      draw: ArenaFigure.as.bind(ArenaFigure, bearing) }];
    for (const r of play.rats.about) {
      const { at: now, gone } = play.ratAt(r), how = { facing: r.facing, gone, dead: r.doing === 'fallen' };
      if (!this.sees(now, size)) { continue; }
      out.push({ id: `rat-${r.id}`, at: now, put: this.put(now, points), unit, tall: ArenaRatFigure.tall,
        wide: ArenaRatFigure.wide, draw: ArenaRatFigure.as.bind(ArenaRatFigure, how) });
    }
    return out;
  }
  // What is loose and in view.
  loose(size: Both): Thing[] {
    const { play } = this, { kinds = {} } = play.arena, out: Thing[] = [];
    for (const t of play.loose.all) {
      const look = ArenaThings.look(t, kinds), picture = look && this.strips.of(look.file);
      const { at, turn } = play.thingAt(t);
      if (!picture || !this.sees(at, size, 4)) { continue; }
      const { size: [wide, tall], foot, unit, file } = look, left = ArenaStanding.turned(turn, look) * wide;
      out.push({ key: file, picture, cut: [left, 0, wide, tall], shade: [left, tall, wide, tall], foot, unit, at,
        up: t.up, wide: Math.max(...t.foot) / 2 });
    }
    return out;
  }
  // The crystals in view: those awake with their light in them, but for the one whose light whoever walks there has taken.
  crystals(size: Both): Thing[] {
    const { arena: { kinds = {}, crystals = [] }, person } = this.play;
    return crystals.filter(c => this.sees(c.at, size, 4)).flatMap(({ of, cut, at, reach }): Thing[] => {
      const lit = person.can(of) && person.of !== of, kind = kinds[`gem-${cut}`], look = (lit ? kind?.lit : undefined) ?? kind;
      const picture = look && this.strips.of(look.file);
      if (!picture) { return []; }
      const { size: [wide, tall], foot, unit, file } = look;
      return [{ key: file, picture, cut: [0, 0, wide, tall], shade: [0, tall, wide, tall], foot, unit, at, up: 0, wide: reach,
        ...lit && { glow: { ink: ArenaStanding.inks[of] ?? '#c8d4e8', reach: 2.4 } } }];
    });
  }
  // The light of each that is awake.
  private static readonly inks: Readonly<Record<string, string>> = { mage: '#7f9cff', warrior: '#ff8a6a' };
  // Which of a strip's pictures a thing turned so is.
  private static turned(turn: number, { turns }: Strip): number {
    const at = Math.round(turn / (2 * Math.PI) * turns) % turns;
    return at < 0 ? at + turns : at;
  }
}
