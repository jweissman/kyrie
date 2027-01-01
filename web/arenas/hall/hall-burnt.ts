import type { Point } from 'kyr-cartographer';
import { FireLeft } from '../../effects/spells/fire-left';
import { FireParts } from '../../effects/spells/fire-parts';
import type { Piece } from '../../effects/spells/piece';
import { HallFalls } from './hall-falls';
import type { Rat } from './hall-rats';

// What a great fire does to whoever was in it, by how long since alone (DR-717): they are black with soot, which wears
// off; flames lick about them for a while; and some smoke goes up.
export class HallBurnt {
  // How tall each kind is for a flame, in squares.
  private static readonly tall = { rat: 0.42, slinger: 0.9, trapper: 0.9, archer: 0.9, ogre: 2.3, goblin: 0.9,
    wolf: 0.75, zombie: 1.2, gnoll: 1.3 } as const;
  // How black they are at the most, and when that begins to wear off and has, in seconds.
  private static readonly soot = { most: 0.74, from: 5, to: 9 } as const;
  static sooty({ burns }: Rat): number {
    if (burns === undefined) { return 0; }
    const { most, from, to } = HallBurnt.soot, s = burns / 1000;
    return most * FireParts.soft(s / 0.4) * (1 - FireParts.soft((s - from) / (to - from)));
  }
  static pieces(rats: ReadonlyMap<number, Rat>, still: boolean,
    [l, t, r, b]: readonly [number, number, number, number]): Piece[] {
    const out: Piece[] = [];
    for (const [n, rat] of rats) {
      const { burns, kind, dead } = rat;
      if (burns === undefined || burns > 6000) { continue; }
      const at: Point = HallFalls.at(rat, still), s = still ? Math.min(burns / 1000, 0.4) : burns / 1000;
      if (at[0] < l || at[0] > r || at[1] < t || at[1] > b + 2) { continue; }
      const tall = HallBurnt.tall[kind] * (dead === undefined ? 1 : 0.7), lies = kind === 'rat' ? 1 : 3;
      for (const p of FireLeft.catches(`burns/${n}`, { at, up: HallFalls.up(rat, still), tall }, s - 0.05, lies)) {
        out.push(p);
      }
      if (kind === 'rat' || still) { continue; }
      for (const p of FireLeft.smokes(`fumes/${n}`, at, s - 1.3, kind === 'ogre' ? 0.42 : 0.2)) {
        out.push({ ...p, up: dead === undefined ? tall * 0.8 : 0.2 });
      }
    }
    return out;
  }
}
