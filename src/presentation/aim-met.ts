import type { CampaignEvent } from '../record';
import type { ActionFeedback } from './action-feedback';
import type { ExchangeLine } from './narrator';
import type { PlayerSnapshot } from './player-view';
import { FictionalTime } from '../time';
import { AimSaid } from './aim-said';
import { ToldConsequences } from './told-consequences';

// The aim followed, met by the act just done: said to be met, and what the company follows now in its place, said
// with it (OR-10865). The sister's pin taken up had said "She went down for the heart of the vein", and the page went
// on with no aim, no gold and no word of either (impatient-presser-v3-4, P113).
export class AimMet {
  // Met where the act's own record has it so (AimsConcluded, OR-11280): an aim that lapsed, whatever else was seen
  // through beside it, or was let go of, is not said to be met.
  // events: the act, and the journey's legs it ended (ToldConsequences.units).
  static of(before: PlayerSnapshot, after: PlayerSnapshot, events: () => readonly CampaignEvent[]):
    Pick<ActionFeedback, 'met' | 'turned'> {
    const was = before.followed, now = after.objectives ?? [];
    if (!was || now.some(o => o.id === was)) { return {}; }
    const met = events().some(e => ToldConsequences.all(e).some(c => c.kind === 'aim' && c.aim === was));
    const next = now.find(o => o.id === after.followed)?.text;
    // By its first clause: the whole of it is the Book's, and the party's aside's.
    const on = next && `${AimSaid.title(FictionalTime.prose(next))}.`;
    return met ? { met: on ? { on } : {} } : on ? { turned: { on } } : {};
  }
  // One that a story put another in place of is not said to be met, and what is followed now is said all the same: a
  // ladder found behind the wheel had turned "the cut wall goes up to the sky" into a spider to be got past, and the
  // page went on with another aim and no word of it (OR-11664).
  static lines({ met, turned }: Pick<ActionFeedback, 'met' | 'turned'>): ExchangeLine[] {
    const now = met?.on ?? turned?.on, said = [...met ? ['Your aim is met.'] : [], ...now ? [`Your aim now: ${now}`] : []];
    return said.length ? [{ text: said.join(' '), kind: 'change' }] : [];
  }
}
