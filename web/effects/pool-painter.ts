import type { Box, Point, View } from './effect-types';
import { GlCard } from './gl-card';
import { type Pool, Pools, type Ring } from './pools';
import { substances } from './substances';
import { water } from './water-shader';

// What stands beyond a pool and is seen in it: the middle of each pillar, half its width and the foot of its near side;
// and each fire, where it is and how bright.
export interface Beyond { piers: readonly number[][]; fires: readonly number[][] }
// A pool as it is to be drawn: as much of it as is seen, in triangles; the rings on it; and when.
export interface Surface {
  pool: Pool; within: readonly Point[]; beyond: Beyond; rings: readonly Ring[]; seconds: number;
}

// Draws the surface of still water, by the light that lies on the floor.
export class PoolPainter {
  constructor(private readonly card: GlCard) {}
  // field: the light; deep: how far from the eye it is, which is the floor's.
  draw({ pool, within, beyond, rings, seconds }: Surface, field: WebGLTexture,
    { view, deep }: { view: View; deep: number }): void {
    const { card } = this, { colours, strong, grain } = substances.water!, { rows } = PoolPainter;
    const [left, top, right, foot] = Pools.box(pool), { x, y, scale, wide, tall } = view;
    card.use(water, {
      colours: colours.flatMap(c => GlCard.part(c)),
      about: [(left + right) / 2, (top + foot) / 2, (right - left) / 2, (foot - top) / 2],
      eye: PoolPainter.eye(view, [left, top, right, foot]),
      how: [seconds * grain.speed % 6400, strong, 0, 0], glow: GlCard.part(substances.fire!.light!.colour),
      piers: rows(beyond.piers, 6), fires: rows(beyond.fires, 6),
      rings: rows(rings.map(ring => PoolPainter.ring(ring, seconds)), Pools.rings.most),
      seen: [scale / wide, -scale / tall, x / wide, 1 - y / tall],
    }, { field });
    card.draw(within.flatMap(([a, b]) =>
      [...card.put(x + a * scale, y + b * scale), a, b, ...Array<number>(15).fill(0), deep]));
  }
  // Whoever looks is over the foot of what is seen, and past the pool: so the fires' paths turn as one walks by it.
  private static eye({ x, y, scale, wide, tall }: View, [left, , right, foot]: Box): number[] {
    const middle = (left + right) / 2, aside = (right - left) * 0.3;
    return [Math.max(middle - aside, Math.min(middle + aside, (wide / 2 - x) / scale)),
      Math.max(foot + 2, Math.min(foot + 12, (tall - y) / scale)), 0, 0];
  }
  // It comes up as the foot goes in, and is gone by its end.
  private static ring({ at: [x, y], since, strong }: Ring, seconds: number): number[] {
    const age = seconds - since, part = age / Pools.rings.seconds;
    return [x, y, age, strong * Math.min(1, age * 4) * Math.max(0, 1 - part) ** 1.5];
  }
  private static rows(all: readonly (readonly number[])[], most: number): number[] {
    return Array.from({ length: most }, (_, i) => all[i] ?? [0, 0, 0, 0]).flat();
  }
}
