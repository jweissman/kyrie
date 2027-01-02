import type { Point } from 'kyr-cartographer';
import type { Effect } from '../../effects/effect-types';
import { FireLeft } from '../../effects/spells/fire-left';
import { FireParts } from '../../effects/spells/fire-parts';
import { Flame } from '../../effects/spells/flame';
import { Force } from '../../effects/spells/force';
import type { Piece } from '../../effects/spells/piece';
import { HallFalls } from './hall-falls';
import { HallRats, type Rat } from './hall-rats';

type View = readonly [number, number, number, number];
// One who burns now: which, where, how strongly, from 0 to 1, and for how many seconds they have.
interface Lit { n: number; at: Point; strong: number; s: number }

// Whoever fire has come to (DR-717, DR-728): flames cling to them while they burn, go with them and stream behind them
// as they run; fire leaps on them from whoever they caught it of; some smoke goes up; and they are black with soot,
// of which whoever burnt keeps the most. All by how long since alone.
export class HallBurnt {
  // How tall each kind is for a flame, and how wide about its middle, in squares.
  private static readonly tall = { rat: 0.42, slinger: 0.9, trapper: 0.9, archer: 0.9, ogre: 2.3, goblin: 0.9,
    wolf: 0.75, zombie: 1.2, gnoll: 1.3, adept: 0.95, captain: 1.35, boar: 1.15 } as const;
  private static readonly wide = { rat: 0.24, slinger: 0.3, trapper: 0.3, archer: 0.3, ogre: 0.72, goblin: 0.3,
    wolf: 0.5, zombie: 0.36, gnoll: 0.42, adept: 0.3, captain: 0.34, boar: 0.75 } as const;
  // How black they are at the most; when that begins to wear off and has, in seconds; and what stays of it on whoever
  // was alight.
  private static readonly soot = { most: 0.74, from: 5, to: 9, stays: 0.55 } as const;
  static sooty({ burns, alight }: Rat): number {
    const { most, from, to, stays } = HallBurnt.soot, { soft } = FireParts;
    const was = burns === undefined ? 0 : soft(burns / 400) * (1 - soft((burns / 1000 - from) / (to - from)));
    return most * Math.max(was, alight === undefined ? 0 : soft(alight / 1200) * stays / most);
  }
  // For how long a fire licks about somebody who did not catch it; and how long it takes to go out on whoever did, and
  // on whoever died of it, both in seconds.
  private static readonly lasts = { licks: 1.1, out: 0.5, dead: 2 } as const;
  // How strongly it burns now, from 0 to 1, and for how long it has.
  private static burning({ burns, alight, quenched = 0, dead }: Rat): [strong: number, since: number] {
    const { licks, out, dead: lies } = HallBurnt.lasts, { soft } = FireParts, down = dead !== undefined;
    if (alight !== undefined) {
      const over = down ? (Math.min(dead, quenched || dead) / 1000 - lies + 0.9) / 0.9 : quenched / 1000 / out;
      return [soft(alight / 180) * (1 - soft(over)), alight / 1000];
    }
    const s = (burns ?? Infinity) / 1000, lasts = down ? lies : licks;
    return [(down ? 1 : 0.75) * soft(s / 0.16) * (1 - soft((s - lasts + 0.6) / 0.6)), s];
  }
  static pieces(rats: ReadonlyMap<number, Rat>, still: boolean, [l, t, r, b]: View): Piece[] {
    const out: Piece[] = [];
    for (const [n, rat] of rats) {
      if (rat.burns === undefined && rat.alight === undefined) { continue; }
      const at: Point = HallFalls.at(rat, still), [strong, since] = HallBurnt.burning(rat);
      if (at[0] < l || at[0] > r || at[1] < t || at[1] > b + 2) { continue; }
      const lit = { n, at, strong, s: still ? 0.4 : since };
      for (const p of strong > 0.01 ? HallBurnt.clings(rat, lit, still) : []) { out.push(p); }
      for (const p of still ? [] : HallBurnt.goes(rat, lit)) { out.push(p); }
    }
    return out;
  }
  // What they throw on the floor: each a little, and all of them together no more than so much.
  static lights(rats: ReadonlyMap<number, Rat>, still: boolean): Effect[] {
    const out: Effect[] = [];
    for (const [n, rat] of rats) {
      const [strong, s] = rat.alight === undefined ? [0, 0] : HallBurnt.burning(rat);
      if (strong < 0.02 || out.length >= 12) { continue; }
      const wavers = still ? 1 : 1 + 0.12 * Math.sin(s * 17 + n), reach = 1 + 0.5 * HallBurnt.tall[rat.kind];
      out.push(FireParts.light(`alight/${n}`, HallFalls.at(rat, still), reach, 0.55 * strong * wavers));
    }
    return Force.shared(out, 2.6);
  }
  // What goes off them: the fire that leaps on them, and their smoke, which comes again for as long as they burn.
  private static goes(rat: Rat, { n, at, strong, s }: Lit): Piece[] {
    const { kind, lick, alight, dead } = rat, out: Piece[] = [], { tall } = HallBurnt;
    if (lick && s < 0.4) { out.push(HallBurnt.leaps(lick, at, { n, s, up: tall[kind] * 0.5 })); }
    if (kind === 'rat') { return out; }
    const since = s - (alight === undefined ? 1.1 : 0.5), again = alight === undefined || strong < 0.5 ? 9 : 1.9;
    for (const p of since < 4 || strong > 0.5 ? FireLeft.smokes(`fumes/${n}/${Math.floor(since / again)}`, at,
      since % again, kind === 'ogre' ? 0.42 : 0.2) : []) {
      out.push({ ...p, up: dead === undefined ? tall[kind] * 0.8 : 0.2 });
    }
    return out;
  }
  // Fire that leaps from one to another: a tongue of it, which lets go of the first as it takes hold of the next.
  private static leaps([x, y]: Point, [u, v]: Point, { n, s, up }: { n: number; s: number; up: number }): Piece {
    const { soft } = FireParts, head = soft(s / 0.16), tail = soft((s - 0.12) / 0.26), [a, b] = FireParts.own(`leap/${n}`);
    const line = [0, 1, 2, 3].map(i => {
      const on = tail + (head - tail) * i / 3;
      return { at: [x + (u - x) * on, y + (v - y) * on] as Point,
        up: 0.35 + (up - 0.35) * on + 0.55 * Math.sin(Math.PI * on) };
    });
    return { of: 'fireJet', at: [u, v], row: Math.max(y, v) + 0.05, box: [0, 0, 0, 0], line, wides: [0.1, 0.24],
      form: [1.7, 2.7, 1.3 * (1 - tail), s * 7], turned: [0, 0, 0, 2.8], stood: [0, 0, 0], self: [a, b, 1.7, 0.6] };
  }
  // The flames on one of them, from their feet up, who is seen in them; they stream behind it as it runs. Whoever lies
  // burns in three places along their length, each a small fire, whichever way that is: one who has gone down is on
  // their back, with their feet where they stood; and a beast, and whoever was thrown, is about the middle of it.
  private static clings(rat: Rat, lit: Lit, still: boolean): Piece[] {
    const { kind, facing, dead, flies } = rat, { n, at, strong, s } = lit, up = HallFalls.up(rat, still);
    const { tall: { [kind]: tall }, wide: { [kind]: wide } } = HallBurnt;
    if (dead === undefined || kind === 'rat') {
      const high = tall * 1.45, runs = dead === undefined && HallRats.runs(rat) ? 0.45 * tall : 0;
      return [Flame.at(`burns/${n}`, { at, up, row: at[1] + 0.03 }, { wide, high, strong, t: s + n,
        lean: [-Math.cos(facing) * runs, -Math.sin(facing) * runs], sparks: 1, worn: true })];
    }
    const along = flies ? Math.atan2(flies.way[1], flies.way[0]) : HallFalls.facing(rat, still);
    const mid = flies || kind === 'wolf' || kind === 'boar' ? 0 : -0.45;
    return [-1, 0, 1].map(i => {
      const off = (mid + i * 0.3) * tall, on: Point = [at[0] + Math.cos(along) * off, at[1] + Math.sin(along) * off];
      // Each has a round foot, and all are before the body, which is drawn by where its feet are.
      const held = { at: on, up: up + 0.1 * tall, row: Math.max(on[1], at[1]) + 0.05 };
      return Flame.at(`burns/${n}/${i}`, held, { wide: tall * (i ? 0.15 : 0.19), foot: -0.1 * tall, strong,
        high: tall * (0.5 - 0.06 * i - (i ? 0.08 : 0)), t: s + n + i * 0.37, sparks: i ? 0 : 1 });
    });
  }
}
