import type { Point } from 'kyr-cartographer';
import { ArenaFigure } from './arena-figure';
import type { Stood } from './arena-layer';
import type { ArenaLens } from './arena-lens';
import type { ArenaPlay } from './arena-play';
import { ArenaRatFigure } from './arena-rat-figure';
import { ArenaStrips } from './arena-strips';
import { ArenaThings } from './arena-things';
import type { Strip } from './arena-types';

// Something loose as it is drawn: where, in squares; and itself and its shadow, for the canvas.
export interface Laid { at: Point; wide: number; draw(on: CanvasRenderingContext2D): void; shade(on: CanvasRenderingContext2D): void }

// All that stands on the floor of an arena just now, put where the lens sees it: whoever walks there and the rats, whom
// the layers are told of; and what is loose, which brings its own shadow.
export class ArenaStanding {
  private readonly strips: ArenaStrips;
  constructor(readonly play: ArenaPlay, private readonly lens: ArenaLens, wake: () => void) {
    this.strips = new ArenaStrips(play, wake);
  }
  drop(): void { this.strips.drop(); }
  // What of the floor is in view, with a little over.
  private sees([x, y]: Point, [wide, tall]: readonly [number, number], more = 2): boolean {
    const [vx, vy] = this.lens.view([x, y]), by = more * this.lens.scale;
    return vx > -by && vy > -by && vx < wide + by && vy < tall + by;
  }
  private put(at: Point, points: number): [number, number] {
    const [x, y] = this.lens.view(at);
    return [this.lens.put(x) * points, this.lens.put(y) * points];
  }
  who(points: number, size: readonly [number, number]): Stood[] {
    const { play, lens } = this, { at, ...bearing } = play.bearing, unit = lens.scale * points;
    const out: Stood[] = [{ id: 'walker', at, put: this.put(at, points), unit, tall: ArenaFigure.tall, wide: ArenaFigure.wide,
      draw: ArenaFigure.as.bind(ArenaFigure, { ...bearing, at }) }];
    for (const r of play.rats.about) {
      const { at: now, gone } = play.ratAt(r);
      if (!this.sees(now, size)) { continue; }
      out.push({ id: `rat-${r.id}`, at: now, put: this.put(now, points), unit, tall: ArenaRatFigure.tall, wide: ArenaRatFigure.wide,
        draw: ArenaRatFigure.as.bind(ArenaRatFigure, { facing: r.facing, gone, dead: r.doing === 'fallen' }) });
    }
    return out;
  }
  // Whether anything moves that is in view.
  stirs(size: readonly [number, number]): boolean {
    const { rats, loose } = this.play;
    return rats.about.some(r => this.sees(r.at, size)) || loose.awake.some(t => this.sees(t.at, size));
  }
  loose(points: number, size: readonly [number, number]): Laid[] {
    const { play, lens } = this, { kinds = {} } = play.arena, unit = lens.scale * points, out: Laid[] = [];
    for (const t of play.loose.all) {
      const look = ArenaThings.look(t, kinds), image = look && this.strips.of(look.file), { at, turn } = play.thingAt(t);
      if (!image || !this.sees(at, size, 4)) { continue; }
      const [x, y] = this.put(at, points), cut = { look, image, turn: ArenaStanding.turned(turn, look), unit };
      out.push({ at, wide: Math.max(...t.foot) / 2, draw: ArenaStanding.strip.bind(ArenaStanding, cut, [x, y - t.up * unit], 0),
        shade: ArenaStanding.strip.bind(ArenaStanding, cut, [x + t.up * unit * 0.35, y + t.up * unit * 0.25], 1) });
    }
    return out;
  }
  private static turned(turn: number, { turns }: Strip): number {
    const at = Math.round(turn / (2 * Math.PI) * turns) % turns;
    return at < 0 ? at + turns : at;
  }
  // One of a strip's pictures laid with the middle of its foot at a point of the canvas: itself, or its shadow.
  private static strip({ look: { size: [wide, tall], foot, unit: own }, image, turn, unit }: { look: Strip; image: HTMLCanvasElement;
    turn: number; unit: number }, [x, y]: Point, row: 0 | 1, on: CanvasRenderingContext2D): void {
    const by = unit / own;
    on.drawImage(image, turn * wide, row * tall, wide, tall, x - foot[0] * by, y - foot[1] * by, wide * by, tall * by);
  }
}
