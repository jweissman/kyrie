import type { Effect, Point } from './effect-types';

// A fire as an arena's sheet tells of it (scripts/arenas): where it stands on the floor; how far its coals go from
// their middle, and how high they are over the floor; and how strong its light is, and how far it goes, in squares.
export interface Fire {
  name: string; kind: string; at: Point; wide: number; high: number; bright: number; reach: number;
}

interface Grown { name: string; kind?: string; at: readonly number[] }

// What burns in an arena, and the mist that lies in it. A sheet's reach is as far as a fire lights plainly; its last
// light goes some way past that.
export class EffectPlaces {
  static of(fires: readonly Fire[] = []): Effect[] {
    return fires.map(({ name: key, at, wide: size, high, bright, reach }) =>
      ({ key, at, size, high, bright, reach: reach * 1.6, substance: 'fire', shape: 'ball' }));
  }
  // Mist lies among the roots of a great tree, in low banks about it, and thinner than it might be.
  static mists(pointed: readonly Grown[] = []): Effect[] {
    return pointed.filter(p => p.kind === 'greattree').flatMap(({ name, at: [x, y, wide, tall] }) =>
      EffectPlaces.banks.map(([a, b, size], i) => ({ key: `${name}/mist/${i}`, substance: 'mist', shape: 'bank',
        at: [x! + wide! / 2 + a, y! + tall! / 2 + b] as const, size, strong: 0.55 })));
  }
  // Where each bank begins, from the tree's middle, and its size, in squares.
  private static readonly banks = [[-20, -7, 7], [-5, -11, 6], [6, -3, 7.5], [-17, 8, 7.5], [1, 10, 7]] as const;
}
