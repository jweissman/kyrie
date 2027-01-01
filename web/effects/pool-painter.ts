import type { Box, Point, View } from './effect-types';
import { GlCard, type Kept, type Shaders } from './gl-card';
import { lying } from './hall-shader';
import { type Pool, Pools, type Ring } from './pools';
import { substances } from './substances';
import { bed, WaterShader } from './water-shader';

// What stands beyond a pool and is seen in it: the middle of each pillar, half its width and the foot of its near side;
// and each fire, where it is and how bright.
export interface Beyond { piers: readonly number[][]; fires: readonly number[][] }
// A pool as it is to be drawn: as much of it as is seen, in triangles; the rings on it; and when.
export interface Surface {
  pool: Pool; within: readonly Point[]; beyond: Beyond; rings: readonly Ring[]; seconds: number;
}

// What of a pool is always the same: the program that draws it; as much of it as is seen, which the card keeps; its
// box; and what its shader is told of it.
interface Told { by: string; within: Kept; box: Box; about: readonly number[]; piers: readonly number[];
  fires: readonly number[] }

// Draws the surface of still water, by the light that lies on the floor.
export class PoolPainter {
  private static readonly colours = substances.water!.colours.flatMap(c => GlCard.part(c));
  private static readonly glow = GlCard.part(substances.fire!.light!.colour);
  private static readonly unmoved = Array<number>(4 * Pools.rings.most).fill(0);
  private readonly told = new Map<Pool, Told>();
  // The baked net of light, where there is one to lay on its bed in this frame.
  net?: WebGLTexture;
  // How strong the net is: the sky's part of it, and that of whatever fire lights it; and the sky's colour.
  private static readonly lit = [0.85, 1.4] as const;
  private static readonly sky = PoolPainter.colours.slice(12);
  constructor(private readonly card: GlCard) {}
  // field: the light; deep: how far from the eye it is, which is the floor's.
  draw(surface: Surface, field: WebGLTexture, { view, deep }: { view: View; deep: number }): void {
    const { card, net } = this, { strong, grain } = substances.water!, { colours, glow, sky, lit } = PoolPainter;
    const { by, within, box, about, piers, fires } = this.known(surface, deep);
    const when = surface.seconds * grain.speed % 6400;
    const { x, y, scale, wide, tall } = view, same = { about, rings: PoolPainter.round(surface),
      seen: [scale / wide, -scale / tall, x / wide, 1 - y / tall],
      onto: [2 * scale / wide, -2 * scale / tall, 2 * x / wide - 1, 1 - 2 * y / tall] };
    if (net) {
      card.clock.at('net');
      card.use(bed, { ...same, sky, how: [when, ...lit, 0] }, { field, net }, lying);
      card.again(within);
      card.clock.at('water');
    }
    card.use(by, { ...same, colours, glow, piers, fires, eye: PoolPainter.eye(view, box),
      how: [when, strong, 0, 0] }, { field }, lying);
    card.again(within);
  }
  // All that it needs for the surface of so many pools, and for the bed of any.
  static surfaces(all: readonly Beyond[]): Shaders[] {
    return [...new Set(all.map(b => WaterShader.of(PoolPainter.most(b))))].map(source => ({ source, corners: lying }));
  }
  static readonly bed: Shaders = { source: bed, corners: lying };
  // How many pillars, or fires, the program of a pool is made for: two, four or six.
  private static most({ piers, fires }: Beyond): number {
    return Math.min(6, Math.max(2, 2 * Math.ceil(Math.max(piers.length, fires.length) / 2)));
  }
  private static round({ rings, seconds }: Surface): readonly number[] {
    const { rows, unmoved } = PoolPainter;
    return rings.length ? rows(rings.map(ring => PoolPainter.ring(ring, seconds)), Pools.rings.most) : unmoved;
  }
  private known({ pool, within, beyond }: Surface, deep: number): Told {
    const known = this.told.get(pool);
    if (known) { return known; }
    const box = Pools.box(pool), [left, top, right, foot] = box, { rows } = PoolPainter;
    const most = PoolPainter.most(beyond);
    const told = { by: WaterShader.of(most), box, piers: rows(beyond.piers, most), fires: rows(beyond.fires, most),
      about: [(left + right) / 2, (top + foot) / 2, (right - left) / 2, (foot - top) / 2],
      within: this.card.keep(within.flatMap(([a, b]) => [a, b, 0, deep, ...Array<number>(16).fill(0)])) };
    this.told.set(pool, told);
    return told;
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
