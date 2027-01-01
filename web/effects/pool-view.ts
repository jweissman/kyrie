import type { Frame, Stood } from '../arenas/arena-painter';
import type { Blocks } from './blocks';
import type { Effect, Point, View } from './effect-types';
import type { Beyond, Surface } from './pool-painter';
import { type Pool, Pools, type Ring } from './pools';
import { Triangles } from './triangles';

// The still water of an arena (DR-692, OR-14181), as its page sees it: what stands beyond each pool and is seen in it,
// those who walk by it among the rest, and the rings where they step.
export class PoolView {
  // How far somebody goes between one ring and the next, in squares.
  private static readonly step = 0.8;
  readonly pools: Pools;
  private readonly kept: Map<Pool, { within: Point[]; beyond: Beyond }>;
  private readonly last = new Map<string, Point>();
  private rings: Ring[] = [];
  constructor(water: readonly Pool[], blocks: Blocks, fires: readonly Effect[]) {
    this.pools = new Pools(water);
    this.kept = new Map(water.map(pool => [pool, { within: Triangles.of(pool.seen),
      beyond: { piers: Pools.mirrored(pool, blocks.all), fires: Pools.burning(pool, fires) } }]));
  }
  get beyond(): Beyond[] { return [...this.kept.values()].map(k => k.beyond); }
  // What is to be drawn of them now.
  see({ who, seconds, still }: Pick<Frame, 'who' | 'seconds' | 'still'>, view: View): Surface[] {
    for (const one of who) { this.stepped(one, seconds, still); }
    this.rings = this.rings.filter(r => seconds - r.since < Pools.rings.seconds).slice(-Pools.rings.most);
    return this.pools.all.filter(pool => PoolView.seen(pool, view))
      .map(pool => ({ pool, ...this.kept.get(pool)!, rings: this.rings, seconds }));
  }
  private static seen(pool: Pool, { x, y, scale, wide, tall }: View): boolean {
    const [l, t, r, b] = Pools.box(pool);
    return x + r * scale > 0 && y + b * scale > 0 && x + l * scale < wide && y + t * scale < tall;
  }
  // Whether somebody is near enough to be seen in it.
  static near(pool: Pool, [x, y]: Point): boolean {
    const [l, t, r, b] = Pools.box(pool);
    return x > l - 1 && x < r + 1 && y > t - 2 && y < b + 1;
  }
  // A ring wherever somebody has gone a step on in the water, the stronger the deeper they are.
  private stepped({ id, at }: Stood, seconds: number, still: boolean): void {
    const sunk = this.pools.sunk(at), was = this.last.get(id);
    if (!sunk || still) { this.last.delete(id); return; }
    if (was && Math.hypot(at[0] - was[0], at[1] - was[1]) < PoolView.step) { return; }
    this.last.set(id, at);
    this.rings.push({ at, since: seconds, strong: 0.5 + 0.5 * Math.min(1, sunk / 0.3) });
  }
}
