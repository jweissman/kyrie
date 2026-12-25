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
    Pick<ActionFeedback, 'met'> {
    const was = before.followed, now = after.objectives ?? [];
    if (!was || now.some(o => o.id === was) || !events().some(e =>
      ToldConsequences.all(e).some(c => c.kind === 'aim' && c.aim === was))) { return {}; }
    const on = now.find(o => o.id === after.followed)?.text;
    // By its first clause: the whole of it is the Book's, and the party's aside's.
    return { met: on ? { on: `${AimSaid.title(FictionalTime.prose(on))}.` } : {} };
  }
  static lines({ met }: Pick<ActionFeedback, 'met'>): ExchangeLine[] {
    return met ? [{ text: `Your aim is met.${met.on ? ` Your aim now: ${met.on}` : ''}`, kind: 'change' }] : [];
  }
}
