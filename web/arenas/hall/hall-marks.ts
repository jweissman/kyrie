import type { Point } from 'kyr-cartographer';
import type { Effect } from '../../effects/effect-types';
import { BlowMarks } from '../../effects/blow-marks';
import { SpellMarks } from '../../effects/spell-marks';
import { HallArc } from './hall-arc';
import type { Shown } from './hall-bolts';
import { HallGlows } from './hall-glows';
import type { HallPlay } from './hall-play';
import { HallRats, type Rat } from './hall-rats';
import { HallSparks } from './hall-sparks';

// What a painter of effects is told of a run besides who is there: how a bolt flies and breaks, and how a blow is taken
// (SpellMarks, BlowMarks), made of the plain values that the play keeps, and nothing of the play's own.
export class HallMarks {
  // How long a rat shrinks from a blow, in milliseconds; and for how long anything of one is seen.
  private static readonly shrinks = 320;
  private static readonly seen = 500;
  // How long since, in seconds, all that is seen of a blow is for whoever asks for less motion.
  private static readonly rests = 0.12;
  static bolt({ id, at, up, way, flown }: Shown): Effect {
    return SpellMarks.bolt({ key: `bolt/${id}`, of: 'arcane', at, up, way, flown });
  }
  // What their staff throws about them, so that they are found at once.
  static staff(at: Point): Effect {
    return { key: 'staff', at, substance: 'radiance', shape: 'none', size: 1, reach: 7, bright: 0.42 };
  }
  // What the gold about them throws on whoever is near it: of each the less, the further off they are, so that none is
  // seen to come or go; and of no more than a few, as it is asked of everybody in view.
  static golds({ all }: HallSparks, [x, y]: Point): Effect[] {
    const { near, most } = HallMarks.gold, out: Effect[] = [];
    for (const [id, lit] of all) {
      const left = 1 - Math.hypot(lit.at[0] - x, lit.at[1] - y) / near;
      if (left <= 0) { continue; }
      out.push({ key: `gold/${id}`, at: lit.at, substance: 'gold', shape: 'none', size: 1, reach: 1.9,
        strong: Math.min(1, left * 2) * HallSparks.size(lit) });
    }
    return out.sort((a, b) => b.strong! - a.strong!).slice(0, most);
  }
  // How near it is that they are lit by, in squares, and how many of it.
  private static readonly gold = { near: 7, most: 12 } as const;
  // The lights behind it, each a length of the way that it has come.
  static trail({ id, arc, flown }: Shown): Effect[] {
    const long = HallArc.long(arc) || 1, { many, apart, less } = HallGlows.trail, out: Effect[] = [];
    for (let i = 0; i < many && flown > i * apart; i++) {
      const [near, far] = [i, i + 1].map(n => HallArc.place(arc, (flown - n * apart) / long));
      out.push(SpellMarks.trail({ key: `bolt/${id}/${i}`, of: 'arcane', ...far! }, near!, 0.85 * less ** i));
    }
    return out;
  }
  // How far through being hurt a rat is, from 0 to 1.
  static hurt({ struck, dead }: Rat): number {
    return struck && dead === undefined ? Math.min(1, struck.since / this.shrinks) : 0;
  }
  static all({ bolts, rats }: Pick<HallPlay, 'bolts' | 'rats'>, still: boolean): Effect[] {
    const out: (Effect | undefined)[] = [], { rests, seen } = this;
    for (const { id, at, up, since } of bolts.broken) {
      const broke = { key: `bolt/${id}`, of: 'arcane', at, up, since: still ? rests : since / 1000 };
      out.push(SpellMarks.burst(broke), ...SpellMarks.pieces(broke, 7));
    }
    for (const [n, rat] of rats.all) {
      if (!rat.struck || rat.struck.since > seen) { continue; }
      const { since, way } = rat.struck;
      out.push(BlowMarks.puff({ key: `rat-${n}`, at: HallRats.seen(rat), up: 0.16, way, wide: 0.5,
        since: still ? rests : since / 1000 }));
    }
    return out.filter(one => one !== undefined);
  }
}
