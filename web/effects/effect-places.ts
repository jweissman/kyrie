import type { Effect } from './effect-types';

// What burns in an arena, from what can be pointed at in it: a brazier's coals stand so far above its floor, and a
// great fire's bowl is as broad as its place allows (kyr-cartographer's relief, sights.ts and things.ts).
export class EffectPlaces {
  // How broad its coals are, for a place so wide, less its rim; and how high they stand.
  private static readonly coals: Readonly<Record<string, { rim: number; high: number }>> = {
    brazier: { rim: 0.23, high: 0.6 }, greatfire: { rim: 0.52, high: 0.8 } };
  static of(pointed: readonly { name?: string; kind?: string; at: readonly number[] }[]): Effect[] {
    return pointed.flatMap(p => {
      const [x, y, wide, tall] = p.at as [number, number, number, number], bed = EffectPlaces.coals[p.kind ?? ''];
      return bed ? [{ key: p.name ?? `${x},${y}`, substance: 'fire', shape: 'ball', size: wide / 2 - bed.rim,
        high: bed.high, at: [x + wide / 2, y + tall / 2] as const }] : [];
    });
  }
}
