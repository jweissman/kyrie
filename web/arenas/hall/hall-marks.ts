import type { Effect } from '../../effects/effect-types';
import { BlowMarks } from '../../effects/blow-marks';
import { SpellMarks } from '../../effects/spell-marks';
import type { Shown } from './hall-bolts';
import type { HallPlay } from './hall-play';
import { HallRats, type Rat } from './hall-rats';

// What a painter of effects is told of a run besides who is there: how a bolt flies and breaks, and how a blow is taken
// (SpellMarks, BlowMarks), made of the plain values that the play keeps, and nothing of the play's own.
export class HallMarks {
  // How long a rat shrinks from a blow, in milliseconds; and for how long anything of one is seen.
  private static readonly shrinks = 320;
  private static readonly seen = 500;
  // How long since, in seconds, all that is seen of a blow is for whoever asks for less motion.
  private static readonly rests = 0.12;
  static bolt({ id, at, up, way, flown }: Shown): Effect {
    return SpellMarks.bolt({ key: `bolt/${id}`, of: 'force', at, up, way, flown });
  }
  // How far through being hurt a rat is, from 0 to 1.
  static hurt({ struck, dead }: Rat): number {
    return struck && dead === undefined ? Math.min(1, struck.since / this.shrinks) : 0;
  }
  static all({ bolts, rats }: Pick<HallPlay, 'bolts' | 'rats'>, still: boolean): Effect[] {
    const out: (Effect | undefined)[] = [], { rests, seen } = this;
    for (const { id, at, up, since } of bolts.broken) {
      out.push(SpellMarks.burst({ key: `bolt/${id}`, of: 'force', at, up, since: still ? rests : since / 1000 }));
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
