import type { Arena } from '../arenas/arena-types';
import type { ArenaLayer, LayerSight, Stood } from '../arenas/arena-layer';
import { Blocks } from './blocks';
import { EffectPlaces, type Fire } from './effect-places';
import type { Effect, View } from './effect-types';
import { Effects } from './effects';
import { LitFigure } from './lit-figure';
import type { Surface } from './pool-painter';
import { PoolView } from './pool-view';
import type { Pool } from './pools';

type Burning = Arena & { fires?: readonly Fire[]; water?: readonly Pool[] };
// What a layer knows of the arena it is over: what burns there, and what stands in the way of its light.
interface Known {
  arena: Arena; fires: readonly Effect[]; mists: readonly Effect[];
  effects: Effects; figure: LitFigure; pools: PoolView;
}

// The fires of an arena as a layer of its page (DR-688, DR-690, DR-692): their light upon the floor, the shadows of
// whoever walks there, the light upon them, and the flames, each behind or before them as it stands.
export class FireLayer implements ArenaLayer {
  private known?: Known;
  // The nearest to the eye of those figures drawn so far in this frame: flames up to there are drawn.
  private drawn = -Infinity;
  private still = false;
  private surfaces: readonly Surface[] = [];
  // How much of the sky's light is left, of 255 parts of each colour.
  private static readonly sky = [190, 192, 203];
  // The shadows of those who walk are its own.
  readonly shades = true;
  get moving(): boolean { return !this.still && !!this.known?.effects.moving; }
  see(sight: LayerSight): void {
    const { effects, fires, mists, pools } = this.of(sight.arena), view = FireLayer.view(sight);
    [this.drawn, this.still] = [-Infinity, sight.still];
    this.surfaces = pools.see(sight, view);
    effects.see(view, sight.seconds, [...mists, ...fires],
      { walkers: sight.who.map(w => w.at), surfaces: this.surfaces });
  }
  under(on: CanvasRenderingContext2D, sight: LayerSight): void {
    const { arena, seconds, who } = sight, { effects, figure, fires, pools } = this.of(arena);
    FireLayer.dusk(on, sight);
    effects.light(on);
    for (const one of who) {
      on.save();
      sight.clear(on, one.at, LitFigure.reach);
      figure.shadows(on, { ...one, seconds }, { draw: one.draw, fires });
      on.restore();
    }
    pools.draw(on, sight, { view: FireLayer.view(sight), surfaces: this.surfaces,
      laid: (surface, to) => { effects.water(on, surface, to); } });
    effects.low(on);
  }
  // The floors are painted by the light of the sky. Within walls, with fires burning, there is less of it.
  private static dusk(on: CanvasRenderingContext2D, { size: [wide, tall], points }: LayerSight): void {
    on.save();
    on.globalCompositeOperation = 'multiply';
    on.fillStyle = `rgb(${FireLayer.sky.join()})`;
    on.fillRect(0, 0, wide * points, tall * points);
    on.restore();
  }
  behind(on: CanvasRenderingContext2D, { arena }: LayerSight, { at: [, y] }: Stood): void {
    const { drawn } = this;
    this.drawn = Math.max(drawn, y);
    this.of(arena).effects.draw(on, e => e.at[1] > drawn && e.at[1] <= y);
  }
  figure(on: CanvasRenderingContext2D, { arena, seconds }: LayerSight, one: Stood): boolean {
    const { figure, fires, pools } = this.of(arena);
    figure.figure(on, { ...one, seconds, sunk: pools.pools.sunk(one.at) }, { draw: one.draw, fires });
    return true;
  }
  over(on: CanvasRenderingContext2D, { arena }: LayerSight): void {
    this.of(arena).effects.draw(on, e => e.at[1] > this.drawn);
  }
  private of(arena: Arena): Known {
    if (this.known?.arena !== arena) {
      const { fires: burn, water = [], pointed } = arena as Burning, blocks = Blocks.of(pointed ?? []);
      const fires = EffectPlaces.of(burn);
      this.known = { arena, fires, mists: EffectPlaces.mists(pointed),
        effects: new Effects({ blocks }), figure: new LitFigure(blocks), pools: new PoolView(water, blocks, fires) };
    }
    return this.known!;
  }
  private static view({ view, points, size: [wide, tall] }: LayerSight): View {
    const [x, y] = view.view([0, 0]).map(n => view.put(n)) as [number, number];
    return { x: x * points, y: y * points, scale: view.scale * points, wide: wide * points, tall: tall * points };
  }
}
