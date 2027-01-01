import type { Effect, Point } from './effect-types';

// A fire as an arena's sheet tells of it (scripts/arenas): where it stands on the floor; how far its coals go from
// their middle, and how high they are over the floor; and how strong its light is, and how far it goes, in squares.
export interface Fire {
  name: string; kind: string; at: Point; wide: number; high: number; bright: number; reach: number;
}

// What burns in an arena.
export class EffectPlaces {
  static of(fires: readonly Fire[] = []): Effect[] {
    return fires.map(({ name: key, at, wide: size, high, bright, reach }) =>
      ({ key, at, size, high, bright, reach, substance: 'fire', shape: 'ball' }));
  }
}
