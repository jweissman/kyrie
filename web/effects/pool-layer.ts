import type { Arena } from '../arenas/arena-types';
import type { ArenaLayer, LayerSight, Stood } from '../arenas/arena-layer';
import { Blocks } from './blocks';
import type { Fire } from './effect-places';
import type { Box, Point } from './effect-types';
import { Mirrored } from './mirrored';
import { PoolPainter, type Surface } from './pool-painter';
import { type Pool, Pools, type Ring } from './pools';

type Wet = Arena & { fires?: readonly Fire[]; water?: readonly Pool[] };
interface Known { arena: Arena; pools: Pools; about: Map<Pool, Omit<Surface, 'rings'>> }

// The still water of an arena as a layer of its page (DR-692, OR-14181): what stands about it turned over in it, those
// who walk by it among the rest, and rings where they step.
export class PoolLayer implements ArenaLayer {
  // How far somebody goes between one ring and the next, in squares.
  private static readonly step = 0.8;
  private known?: Known;
  private painter?: PoolPainter;
  private readonly mirrored = new Mirrored();
  private rings: Ring[] = [];
  private readonly last = new Map<string, Point>();
  moving = false;
  see({ arena, who, seconds, still, view, size }: LayerSight): void {
    const { pools } = this.of(arena);
    this.moving = !still && pools.all.some(p => PoolLayer.seen(p, view, size));
    for (const one of who) { this.stepped(one, { pools, seconds, still }); }
    this.rings = this.rings.filter(r => seconds - r.since < Pools.rings.seconds).slice(-Pools.rings.most);
  }
  under(on: CanvasRenderingContext2D, sight: LayerSight): void {
    const { arena, view, size, points, seconds, who } = sight, { pools, about } = this.of(arena);
    for (const pool of pools.all) {
      const box = PoolLayer.seen(pool, view, size);
      if (!box) { continue; }
      this.painter ??= new PoolPainter();
      if (!this.painter.able) { return; }
      const scale = view.scale * points, [x, y] = view.view([0, 0]).map(n => view.put(n) * points) as [number, number];
      const picture = this.painter.paint(pool, { ...about.get(pool)!, rings: this.rings }, { box, scale, seconds });
      on.save();
      Blocks.path(on, pool.seen, [x, y, scale]);
      on.clip();
      const [l, t, r, b] = box;
      on.drawImage(picture, x + l * scale, y + t * scale, (r - l) * scale, (b - t) * scale);
      for (const one of who) { this.mirrored.draw(on, { ...one, seconds, sunk: pools.sunk(one.at) }); }
      on.restore();
    }
  }
  // What of a pool is in the view, in squares.
  private static seen(pool: Pool, view: LayerSight['view'], [wide, tall]: readonly [number, number]): Box | undefined {
    const [x, y] = view.view([0, 0]), { scale } = view, [l, t, r, b] = Pools.box(pool);
    const box: Box = [Math.max(l, -x / scale), Math.max(t, -y / scale),
      Math.min(r, (wide - x) / scale), Math.min(b, (tall - y) / scale)];
    return box[2] > box[0] && box[3] > box[1] ? box : undefined;
  }
  // A ring wherever somebody has gone a step on in the water, the stronger the deeper they are.
  private stepped({ id, at }: Stood, when: { pools: Pools; seconds: number; still: boolean }): void {
    const { pools, seconds, still } = when;
    const sunk = pools.sunk(at), was = this.last.get(id);
    if (!sunk || still) { this.last.delete(id); return; }
    if (was && Math.hypot(at[0] - was[0], at[1] - was[1]) < PoolLayer.step) { return; }
    this.last.set(id, at);
    this.rings.push({ at, since: seconds, strong: 0.5 + 0.5 * Math.min(1, sunk / 0.3) });
  }
  private of(arena: Arena): Known {
    if (this.known?.arena !== arena) {
      const { fires = [], water = [], pointed = [] } = arena as Wet, blocks = Blocks.of(pointed);
      const lit = fires.map(f => [...f.at, f.high, f.bright]), pools = new Pools(water);
      const about = new Map(water.map(pool => {
        const [l, t, r, b] = Pools.box(pool), middle: Point = [(l + r) / 2, (t + b) / 2];
        const near = lit.filter(f => Math.hypot(f[0]! - middle[0], f[1]! - middle[1]) < (r - l) / 2 + 14);
        return [pool, { piers: Pools.mirrored(pool, blocks.all), fires: PoolPainter.near(near, middle) }] as const;
      }));
      [this.known, this.rings] = [{ arena, pools, about }, []];
      this.last.clear();
    }
    return this.known!;
  }
}
