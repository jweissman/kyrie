import type { PlaceGround } from './place-ground';
import type { PlaceSites } from './place-sites';
import type { PlaceBook } from './place-types';

// What is done on each cell. Each use likes to be near some things and away from others; it takes the cell that suits
// it best and then those beside its own, until it has its share, so that it is a neighbourhood and not a scattering.
export class PlaceUses {
  private static best(of: readonly number[], by: readonly number[]): number {
    return of.reduce((a, b) => by[b]! > by[a]! ? b : a);
  }
  static of(ground: PlaceGround, sites: PlaceSites, { uses }: PlaceBook): Map<number, string> {
    const out = new Map<number, string>();
    for (const within of [true, false]) {
      const names = Object.keys(uses).filter(u => uses[u]!.within === within);
      const free = new Set(Array.from({ length: ground.many }, (_, n) => n).filter(n => sites.free(n)
        && sites.inside.has(n) === within));
      const all = free.size, sum = names.reduce((s, u) => s + uses[u]!.share, 0), has = new Map(names.map(u => [u, 0]));
      const like = new Map(names.map(u => [u, Array.from({ length: ground.many }, (_, n) => sites.liked(uses[u]!.likes,
        n)
        + 0.12 * ground.chance.of(`${u} ${n}`))]));
      while (free.size && names.length) {
        const use = names.reduce((a, b) => has.get(b)! < has.get(a)! ? b : a), own = like.get(use)!;
        const rim = [...free].filter(n => ground.about(n).some(m => out.get(m) === use));
        // Another place for it, where all that is beside its own is much worse.
        const best = PlaceUses.best([...free], own), near = rim.length ? PlaceUses.best(rim, own) : best,
          at = own[best]! > own[near]! + 0.55 ? best : near;
        free.delete(at); out.set(at, use);
        has.set(use, has.get(use)! + 1 / (all * uses[use]!.share / sum));
      }
    }
    return out;
  }
}
