import type { Point } from 'kyr-cartographer';
import { FireLeft } from '../../effects/spells/fire-left';
import { FireParts } from '../../effects/spells/fire-parts';
import type { Piece } from '../../effects/spells/piece';
import { HallFalls } from './hall-falls';
import { HallRats, type Rat } from './hall-rats';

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
  // How wide each kind is about its middle for a flame, in squares; and for how long one burns, in seconds, of whom the
  // rules say nothing more (Rat.alight).
  private static readonly wide = { rat: 0.24, slinger: 0.3, trapper: 0.3, archer: 0.3, ogre: 0.72, goblin: 0.3,
    wolf: 0.5, zombie: 0.36, gnoll: 0.42 } as const;
  private static readonly lasts = 2.3;
  // How strongly it burns now, from 0 to 1, and for how long it has.
  private static burning({ burns = Infinity, dead }: Rat): [strong: number, since: number] {
    const s = burns / 1000, lasts = HallBurnt.lasts + (dead === undefined ? 0 : 0.8);
    return [FireParts.soft(s / 0.16) * (1 - FireParts.soft((s - lasts + 0.9) / 0.9)), s];
  }
  static pieces(rats: ReadonlyMap<number, Rat>, still: boolean,
    [l, t, r, b]: readonly [number, number, number, number]): Piece[] {
    const out: Piece[] = [];
    for (const [n, rat] of rats) {
      const [strong, s] = HallBurnt.burning(rat), at: Point = HallFalls.at(rat, still);
      if (at[0] < l || at[0] > r || at[1] < t || at[1] > b + 2) { continue; }
      if (strong > 0.01) { out.push(HallBurnt.clings(rat, { n, at, strong, s: still ? 0.4 : s }, still)); }
      if (rat.kind === 'rat' || still || rat.burns === undefined || s > 4) { continue; }
      for (const p of FireLeft.smokes(`fumes/${n}`, at, s - 1.3, rat.kind === 'ogre' ? 0.42 : 0.2)) {
        out.push({ ...p, up: rat.dead === undefined ? HallBurnt.tall[rat.kind] * 0.8 : 0.2 });
      }
    }
    return out;
  }
  // The flames on one of them, which go with it and lean back as it runs. Whoever lies is wide, and not tall.
  private static clings(rat: Rat, { n, at, strong, s }: { n: number; at: Point; strong: number; s: number },
    still: boolean): Piece {
    const { kind, facing, dead } = rat, lies = dead !== undefined && kind !== 'rat', { tall: high, wide: broad } = HallBurnt;
    const tall = high[kind] * (lies ? 0.4 : 1), wide = lies ? high[kind] * 0.5 : broad[kind];
    const lean = dead === undefined && HallRats.runs(rat) ? 0.55 : 0, [a, b] = FireParts.own(`burns/${n}`);
    const side = Math.cos(facing) * lean, far = wide * 1.35 + Math.abs(side) * tall;
    return { of: 'fireClings', at, up: HallFalls.up(rat, still), row: at[1] + 0.03, box: [-far, -0.12 * tall, far, tall * 1.75],
      form: [tall, wide, strong, s + a], turned: [-side / 1.6, 0, 0, 0], self: [a, b, 0, 1] };
  }
}
