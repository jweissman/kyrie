import { GroveTree } from '../../web/solids/grove-tree';
import { Leafage } from '../../web/solids/leafage';
import type { SolidPlace, V } from '../../web/solids/solid-types';
import { Ways } from '../../web/solids/solid-ways';
import { Solids } from '../../web/solids/solids';

// Places made to be too large, for the monuments' bench (scripts/performance/monuments.ts): what the solids cost as a
// place grows past any there is. The wood: the grove's great tree, the dearest thing made of solids, planted so many
// times to a side. The monument: a tower of so many storeys, each a floor on a colonnade with a stair up to the next,
// one over another, as the terraces of a great house are. Neither is a place of the world; both are made of its parts.
export class MonumentPlaces {
  // How far apart the trees stand: their crowns just meet.
  static readonly apart = [16, 11] as const;
  private static readonly lamp = Ways.unit([-0.72, 0.04, 0.58]);
  static wood(side: number): SolidPlace {
    const of = new Solids(), leaves = new Leafage(), [a, b] = MonumentPlaces.apart;
    for (let i = 0; i < side; i++) {
      for (let k = 0; k < side; k++) { new GroveTree(of, leaves, [i * a, k * b]).put(); }
    }
    const [lo, hi] = MonumentPlaces.box(of.floats, leaves.cards);
    MonumentPlaces.ground(of, lo, hi);
    return MonumentPlaces.placed(of, [lo, hi], { leaves: leaves.cards, sheets: new Float32Array() });
  }
  // Each storey stands back from the one under it by a bay, and is as high as a storey of the great house.
  private static readonly bay = 2.4;
  private static readonly high = 4;
  static monument(storeys: number): SolidPlace {
    const of = new Solids(), { bay, high } = MonumentPlaces, bays = storeys + 4;
    for (let n = 0; n < storeys; n++) { MonumentPlaces.storey(of, (bays - n) * bay / 2, n * high); }
    const [lo, hi] = MonumentPlaces.box(of.floats);
    MonumentPlaces.ground(of, lo, hi);
    return MonumentPlaces.placed(of, [lo, hi]);
  }
  // A floor, its columns all round its edge, the beams on them, and a stair up its south side.
  private static storey(of: Solids, half: number, up: number): void {
    const { bay, high } = MonumentPlaces, many = Math.round(2 * half / bay), edge = half - 0.5;
    of.piece({ at: [0, 0, up + 0.2], half: [half, half, 0.2], stuff: 'paving', round: 0.05, fine: 1.2 });
    for (let i = 0; i <= many; i++) {
      const along = -edge + 2 * edge * i / many;
      const places = [[along, -edge], [along, edge], [-edge, along], [edge, along]] as const;
      for (const [j, [x, y]] of places.entries()) {
        if ((i === 0 || i === many) && j >= 2) { continue; }
        MonumentPlaces.column(of, [x, y, up + 0.4]);
      }
    }
    for (const [from, to] of [[[-edge, -edge], [edge, -edge]], [[edge, -edge], [edge, edge]], [[edge, edge],
      [-edge, edge]], [[-edge, edge], [-edge, -edge]]] as const) {
      of.beam([from[0], from[1], up + high - 0.2], [to[0], to[1], up + high - 0.2], [0.7, 0.4], { stuff: 'wall' });
    }
    MonumentPlaces.stair(of, [0, edge + 1.6, up + 0.4], high - 0.4);
  }
  private static column(of: Solids, [x, y, z]: V): void {
    of.piece({ at: [x, y, z + 0.15], half: [0.34, 0.34, 0.15], stuff: 'wall', shade: 1.3 });
    of.turned([x, y, z + 0.3], [[0.3, 0], [0.24, 0.1], [0.24, 1.6], [0.2, 3.0], [0.24, 3.1], [0.32, 3.2], [0.32, 3.3],
      [0, 3.3]], 'wall', { sides: 18, shade: 1.3 });
  }
  private static stair(of: Solids, [x, y, z]: V, rise: number): void {
    const steps = 14, tread = 0.3, step = rise / steps;
    for (let i = 0; i < steps; i++) {
      of.piece({ at: [x, y - i * tread, z + (i + 0.5) * step], half: [1.4, tread / 2, step / 2], stuff: 'wall',
        round: 0.03, whole: true });
    }
  }
  private static ground(of: Solids, lo: V, hi: V): void {
    of.piece({ at: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, -0.5], half: [(hi[0] - lo[0]) / 2,
      (hi[1] - lo[1]) / 2, 0.5], stuff: 'dirt', round: 0 });
  }
  // The box that every corner and leaf is in, and a little more.
  private static box(floats: Float32Array, cards: Float32Array = new Float32Array()): [V, V] {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const [all, each] of [[floats, Solids.wide], [cards, Leafage.wide]] as const) {
      for (let i = 0; i < all.length; i += each) {
        for (let n = 0; n < 3; n++) { lo[n] = Math.min(lo[n]!, all[i + n]!); hi[n] = Math.max(hi[n]!, all[i + n]!); }
      }
    }
    return [[lo[0]! - 2, lo[1]! - 2, Math.min(lo[2]!, -1) - 0.2], [hi[0]! + 2, hi[1]! + 2, hi[2]! + 1]];
  }
  private static placed(of: Solids, [lo, hi]: [V, V], airy?: SolidPlace['airy']): SolidPlace {
    const { floats, faces, bodies, stairs } = of;
    return { solids: { floats, ...faces, bodies, stairs }, lamp: MonumentPlaces.lamp, bright: 5, water: -9,
      edge: Infinity, foot: -50, lo, hi, day: true, each: 1.5, ...airy && { airy } };
  }
}
