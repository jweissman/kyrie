import type { Arena } from '../arenas/arena-types';
import type { ArenaLayer, LayerSight, Stood } from '../arenas/arena-layer';
import { Blocks } from './blocks';
import { EffectPlaces, type Fire } from './effect-places';
import type { Effect, View } from './effect-types';
import { Effects } from './effects';
import { LitFigure } from './lit-figure';
import { type Pool, Pools } from './pools';

type Burning = Arena & { fires?: readonly Fire[]; water?: readonly Pool[] };
// What a layer knows of the arena it is over: what burns there, and what stands in the way of its light.
interface Known {
  arena: Arena; fires: readonly Effect[]; mists: readonly Effect[]; effects: Effects; figure: LitFigure; pools: Pools;
}

// The fires of an arena as a layer of its page (DR-688, DR-690, DR-692): their light upon the floor, the shadows of
// whoever walks there, the light upon them, and the flames, each behind or before them as it stands.
export class FireLayer implements ArenaLayer {
  private known?: Known;
  // The nearest to the eye of those figures drawn so far in this frame: flames up to there are drawn.
  private drawn = -Infinity;
  private still = false;
  // The shadows of those who walk are its own.
  readonly shades = true;
  get moving(): boolean { return !this.still && !!this.known?.effects.moving; }
  see(sight: LayerSight): void {
    const { effects, fires, mists } = this.of(sight.arena);
    [this.drawn, this.still] = [-Infinity, sight.still];
    effects.see(FireLayer.view(sight), sight.seconds, [...mists, ...fires], sight.who.map(w => w.at));
  }
  under(on: CanvasRenderingContext2D, sight: LayerSight): void {
    const { arena, seconds, who } = sight, { effects, figure, fires } = this.of(arena);
    effects.light(on);
    for (const one of who) {
      on.save();
      sight.clear(on, one.at, LitFigure.reach);
      figure.shadows(on, { ...one, seconds }, { draw: one.draw, fires });
      on.restore();
    }
    effects.low(on);
  }
  behind(on: CanvasRenderingContext2D, { arena }: LayerSight, { at: [, y] }: Stood): void {
    const { drawn } = this;
    this.drawn = Math.max(drawn, y);
    this.of(arena).effects.draw(on, e => e.at[1] > drawn && e.at[1] <= y);
  }
  figure(on: CanvasRenderingContext2D, { arena, seconds }: LayerSight, one: Stood): boolean {
    const { figure, fires, pools } = this.of(arena);
    figure.figure(on, { ...one, seconds, sunk: pools.sunk(one.at) }, { draw: one.draw, fires });
    return true;
  }
  over(on: CanvasRenderingContext2D, { arena }: LayerSight): void {
    this.of(arena).effects.draw(on, e => e.at[1] > this.drawn);
  }
  private of(arena: Arena): Known {
    if (this.known?.arena !== arena) {
      const { fires: burn, water = [], pointed } = arena as Burning, blocks = Blocks.of(pointed ?? []);
      this.known = { arena, fires: EffectPlaces.of(burn), mists: EffectPlaces.mists(pointed),
        effects: new Effects({ blocks }), figure: new LitFigure(blocks), pools: new Pools(water) };
    }
    return this.known!;
  }
  private static view({ view, points, size: [wide, tall] }: LayerSight): View {
    const [x, y] = view.view([0, 0]).map(n => view.put(n)) as [number, number];
    return { x: x * points, y: y * points, scale: view.scale * points, wide: wide * points, tall: tall * points };
  }
}
