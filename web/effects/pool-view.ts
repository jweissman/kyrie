import type { LayerSight, Stood } from '../arenas/arena-layer';
import { Blocks } from './blocks';
import type { Box, Effect, Point, View } from './effect-types';
import { Mirrored } from './mirrored';
import type { Beyond, Surface } from './pool-painter';
import { type Pool, Pools, type Ring } from './pools';

// How its surfaces are laid on a canvas: in what view, and by what, each where it is told to.
interface Laying { view: View; surfaces: readonly Surface[]; laid: (surface: Surface, to: Box) => void }

// The still water of an arena (DR-692, OR-14181), as its page sees it: what stands beyond each pool and is seen in it,
// those who walk by it among the rest, and the rings where they step.
export class PoolView {
  // How far somebody goes between one ring and the next, in squares.
  private static readonly step = 0.8;
  readonly pools: Pools;
  private readonly beyond: Map<Pool, Beyond>;
  private readonly mirrored = new Mirrored();
  private readonly last = new Map<string, Point>();
  private rings: Ring[] = [];
  constructor(water: readonly Pool[], blocks: Blocks, fires: readonly Effect[]) {
    this.pools = new Pools(water);
    this.beyond = new Map(water.map(pool =>
      [pool, { piers: Pools.mirrored(pool, blocks.all), fires: Pools.burning(pool, fires) }]));
  }
  // What is to be drawn of them now.
  see({ who, seconds, still }: LayerSight, view: View): Surface[] {
    for (const one of who) { this.stepped(one, seconds, still); }
    this.rings = this.rings.filter(r => seconds - r.since < Pools.rings.seconds).slice(-Pools.rings.most);
    return this.pools.all.flatMap(pool => {
      const box = PoolView.seen(pool, view);
      return box ? [{ pool, box, beyond: this.beyond.get(pool)!, rings: this.rings, seconds }] : [];
    });
  }
  draw(on: CanvasRenderingContext2D, { who, seconds }: LayerSight, { view, surfaces, laid }: Laying): void {
    const { x, y, scale } = view;
    for (const surface of surfaces) {
      const { pool, box: [l, t, r, b] } = surface;
      on.save();
      Blocks.path(on, pool.seen, [x, y, scale]);
      on.clip();
      laid(surface, [x + l * scale, y + t * scale, (r - l) * scale, (b - t) * scale]);
      for (const one of who) { this.mirrored.draw(on, { ...one, seconds, sunk: this.pools.sunk(one.at) }); }
      on.restore();
    }
  }
  private static seen(pool: Pool, { x, y, scale, wide, tall }: View): Box | undefined {
    const [l, t, r, b] = Pools.box(pool);
    const box: Box = [Math.max(l, -x / scale), Math.max(t, -y / scale),
      Math.min(r, (wide - x) / scale), Math.min(b, (tall - y) / scale)];
    return box[2] > box[0] && box[3] > box[1] ? box : undefined;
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
